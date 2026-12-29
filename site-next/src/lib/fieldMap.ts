import "server-only";
import fs from "fs";
import path from "path";
import * as cheerio from "cheerio";

export interface PagemapEntry {
  id: string;
  kind: "text" | "html" | "image" | "imageAlt" | "href";
  label: string;
  group: string;
  value: string;
}

const PAGEMAP_DIR = path.join(process.cwd(), "src/data/pagemaps");

// Match the new public templates to the original editable fields. Keep their
// identifiers stable so existing CMS edits survive the redesign.
const marketingFields: Record<string, number[]> = {
  home: [11,37,38,39,40,41,42,43,44,45,73],
  "contact-us": [3,4],
  "game-development-team": [3],
  services: [3],
  "about-us": [1,3,4,5,6,7,8,9,10,11,12,13,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34],
};

const homeFields: PagemapEntry[] = [
  { id: "e205", kind: "text", group: "Studio homepage", label: "Welcome message", value: "The pug’s got the shades. The duck’s got a plan. All we need is you." },
  { id: "e206", kind: "text", group: "Studio homepage", label: "Coin hunt invitation", value: "Your first quest? Find all 3 coins!" },
  { id: "e201", kind: "text", group: "Studio homepage", label: "Mobile games intro", value: "From the first tap to the final build, we design for touch and test on iOS and Android." },
  { id: "e202", kind: "text", group: "Studio homepage", label: "HTML5 games intro", value: "Browser games that load from a link and work across phones, tablets and desktops." },
  { id: "e203", kind: "text", group: "Studio homepage", label: "Roblox games intro", value: "Multiplayer worlds with challenges, progression and reasons to play together." },
  { id: "e204", kind: "text", group: "Studio homepage", label: "From idea to playable", value: "OOX Limited builds mobile, HTML5 and Roblox games for studios, startups and investors. We turn ideas into playable prototypes in 2–6 weeks. Here’s how a three-week prototype comes together." },
];

const anniversaryFields: PagemapEntry[] = [
  { id: "e201", kind: "text", group: "Our story", label: "Anniversary year", value: "2026" },
  { id: "e202", kind: "text", group: "Our story", label: "Anniversary heading", value: "Level 5 Unlocked" },
  {
    id: "e203",
    kind: "text",
    group: "Our story",
    label: "Anniversary milestone",
    value: "We celebrated our fifth anniversary as a game studio. Our team built more games than in 2025, brought our titles to new marketplaces and formed new partnerships in Asia. We’re also creating more experiences for players on Roblox.",
  },
];

export function getPagemap(routeKey: string): PagemapEntry[] {
  try {
    const raw = fs.readFileSync(path.join(PAGEMAP_DIR, `${routeKey}.json`), "utf-8");
    const entries = (JSON.parse(raw).entries ?? []) as PagemapEntry[];
    const visible = marketingFields[routeKey];
    if (!visible) return entries;
    const kept = entries.filter(e => visible.includes(Number(e.id.slice(1))));
    if (routeKey === "about-us") return [...kept, ...anniversaryFields];
    return routeKey === "home" ? [...homeFields, ...kept] : kept;
  } catch {
    return [];
  }
}

export function hasPagemap(routeKey: string): boolean {
  return fs.existsSync(path.join(PAGEMAP_DIR, `${routeKey}.json`));
}

/**
 * Apply a page's admin edits to its frozen body HTML. `edits` is `{ id: value }`
 * keyed by the `data-oox-e` id from the pagemap. Unedited ids are left as frozen.
 * Layout / classes / structure are never touched — only leaf text, image src,
 * alt text and link targets.
 */
export function applyPageEdits(
  bodyHtml: string,
  pagemap: PagemapEntry[],
  edits: Record<string, string> | undefined | null,
): string {
  if (!edits || Object.keys(edits).length === 0) return bodyHtml;
  const byId = new Map(pagemap.map((e) => [e.id, e]));

  const $ = cheerio.load(bodyHtml, {}, false);
  for (const [id, value] of Object.entries(edits)) {
    const entry = byId.get(id);
    if (!entry || value == null) continue;

    if (entry.kind === "imageAlt") {
      $(`[data-oox-e-alt="${id}"]`).attr("alt", value);
      continue;
    }
    if (entry.kind === "href") {
      $(`[data-oox-e-href="${id}"]`).attr("href", value);
      continue;
    }
    const node = $(`[data-oox-e="${id}"]`).first();
    if (!node.length) continue;
    if (entry.kind === "image") {
      node.attr("src", value);
      node.removeAttr("srcset");
    } else if (entry.kind === "html") {
      node.html(value);
    } else {
      node.text(value);
    }
  }
  return $.html();
}
