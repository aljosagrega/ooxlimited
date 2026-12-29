import "server-only";
import { load } from "cheerio";
import { getPagemap } from "./fieldMap";
import { getPageEdits } from "./pageEdits";
import { getFrozenByKey } from "./frozen";
import { sanitizeBodyHtml } from "./sanitize";
import media from "@/data/studio-media.json";

export function studioImage(url: string) {
  const local = media as Record<string, string>;
  return local[url] ?? url;
}

export function textContent(source: string) {
  return load(source.replace(/<br\s*[^>]*>/gi, " "), {}, false)
    .root()
    .text()
    .replace(/\s+/g, " ")
    .trim();
}

// Keep the original editable fields without loading Elementor in the browser.
export function copyFor(key: string) {
  const edits = getPageEdits(key);
  const fields = new Map(getPagemap(key).map((e) => [e.id, edits[e.id] ?? e.value]));
  return (n: number) => textContent(fields.get("e" + n) ?? "");
}

export function serviceCopy(key: string) {
  const copy = copyFor(key);
  const rows = getPagemap(key).filter((e) => e.kind === "text" || e.kind === "html");
  const stop = rows.findIndex((e) => /Frequently Asked/i.test(e.label));
  // Some original desktop/mobile blocks repeat the introduction. The art page
  // also inherited the prototyping template's deliverables and FAQ.
  const omit: Record<string, string[]> = {
    "service__rapid-prototyping": ["e4"],
    "service__animation-3d-modeling": ["e6"],
    "service__full-cycle-development": ["e5"],
    "service__art-design-art-direction": ["e15", "e16", "e17", "e18", "e19", "e20", "e21", "e29", "e30"],
  };
  const content = rows
    .slice(3, stop < 0 ? undefined : stop)
    .filter((entry) => !omit[key]?.includes(entry.id))
    .map((entry) => ({
      heading: entry.label.startsWith("H"),
      text: copy(Number(entry.id.slice(1))),
    }));
  if (key === "service__art-design-art-direction") return { content, questions: [] };
  const $ = load(getFrozenByKey(key)?.bodyHtml ?? "");
  const questions = $("details")
    .toArray()
    .map((el) => ({
      question: $(el).find("summary").text().trim(),
      answer: $(el)
        .find("[data-oox-e]")
        .toArray()
        .map((a) => copy(Number(a.attribs["data-oox-e"].slice(1))))
        .join(" "),
    }))
    .filter((row) => row.question && row.answer);
  return { content, questions };
}

export function articleContent(source: string) {
  const $ = load(sanitizeBodyHtml(source), {}, false);
  $("style,h1").remove();
  $("table").wrap(
    '<div class="table-scroll" tabindex="0" role="region" aria-label="Scrollable table"></div>',
  );
  $("[style]").removeAttr("style");
  $("p").each((_, p) => {
    if (/^by OOX Limited$/i.test($(p).text().trim())) $(p).remove();
  });
  $("img").each((_, img) => {
    const src = $(img).attr("src") || "";
    $(img).attr("src", studioImage(src)).attr("loading", "lazy").removeAttr("srcset");
  });
  return $.html();
}
