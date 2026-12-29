import { getAllPosts, getTeam, getTeamMember } from "./content";
import sitemap from "../app/sitemap";
import { BLOG_PAGE_SIZE } from "./blogRender";
import { archiveUrl } from "./archive";
import { SITE_URL, canonicalUrl } from "./siteUrl";
import services from "@/data/services.json";
import pages from "@/data/pages.json";
import previous from "./previousSiteCopy.json";
import { siteCopy } from "./siteCopy";
import { serviceArt } from "./serviceArt";
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { getPagemap } from "./fieldMap";
import games from "@/data/games.json";
import { organizationJsonLd, pageJsonLd } from "./jsonLd";
import { company } from "./company";
import { PRIVACY, TERMS } from "./legalContent";
import { articleContent, serviceCopy } from "./studioContent";

test("deployment refreshes only untouched CMS copy and leaves saved records intact", () => {
  for (const seed of [...pages, ...services]) {
    const old = previous[seed.slug as keyof typeof previous];
    if (!old) continue;
    const row = { ...seed, ...old };
    assert.deepEqual(siteCopy(row), seed);
    const custom = { ...row, metaTitle: "My custom title", noindex: true };
    assert.deepEqual(siteCopy(custom), { ...seed, metaTitle: custom.metaTitle, noindex: true });
    assert.deepEqual(row, { ...seed, ...old });
  }
});

test("retired profiles stay off the public roster, profile pages, structured data and sitemap", () => {
  const index = sitemap().map((item) => item.url);
  const roster = JSON.stringify(pageJsonLd("/game-development-team/"));
  for (const slug of ["srdan-radujko", "ozren-kolaic"]) {
    assert.equal(getTeamMember(slug), null);
    assert.ok(!index.includes(SITE_URL + "/team/" + slug + "/"));
    assert.ok(!roster.includes(slug));
  }
  for (const { slug } of getTeam()) {
    assert.ok(index.includes(SITE_URL + "/team/" + slug + "/"));
    assert.ok(roster.includes("/team/" + slug + "/"));
  }
});

test("the studio registration matches the legal pages and the organization data", () => {
  const org = organizationJsonLd();
  assert.equal(org.identifier.value, "719529");
  assert.equal(org.legalName, company.name);
  assert.equal(org.address, company.address);
  for (const doc of [PRIVACY, TERMS]) {
    for (const value of Object.values(company)) assert.ok(doc.html.includes(value));
  }
});

test("all published studio contacts use the public inbox", () => {
  const org = organizationJsonLd();
  assert.equal(company.email, "info@ooxlimited.com");
  assert.equal(org.email, company.email);
  assert.equal(org.contactPoint.email, company.email);
  for (const { html } of [PRIVACY, TERMS]) {
    const emails = html.match(/[\w.+-]+@[\w.-]+\.\w+/g);
    assert.deepEqual([...new Set(emails)], [company.email]);
  }
});

test("the studio, blog, missing level and Coin Rush artwork is packaged with the site", () => {
  for (const name of ["about", "crew", "journal", "lost", "pug", "rush", "cover"]) {
    assert.ok(existsSync("public/arcade/" + name + ".webp"));
  }
  assert.ok(existsSync("public/arcade/studio/anniversary-2026.webp"));
});

test("the editable studio timeline includes the fifth anniversary in 2026", () => {
  const fields = getPagemap("about-us");
  const years = fields.filter((field) => /^20\d\d$/.test(field.value));
  assert.deepEqual(
    years.map((field) => Number(field.value)),
    [2020, 2021, 2022, 2023, 2024, 2025, 2026],
  );
  assert.equal(new Set(fields.map((field) => field.id)).size, fields.length);
  const milestone = fields.find((field) => field.label === "Anniversary milestone");
  assert.ok(milestone);
  assert.match(milestone.value, /fifth anniversary.*more games.*marketplaces.*Asia.*Roblox/);
});

test("canonical URLs resolve site paths and survive invalid CMS overrides", () => {
  assert.equal(canonicalUrl("/old/", "services/#intro"), SITE_URL + "/services/");
  assert.equal(canonicalUrl("/old/", "https://example.com/new/"), "https://example.com/new/");
  for (const input of ["http://", "", "mailto:test@example.com", undefined]) {
    assert.equal(canonicalUrl("/blog/", input), SITE_URL + "/blog/");
  }
});

test("the portfolio links to distinct Google Play packages and has local artwork", () => {
  assert.ok(games.length >= 30);
  assert.ok(!games.some((game) => game.url.endsWith("id=com.heavisideapp.heaviside")));
  assert.equal(new Set(games.map((g) => g.id)).size, games.length);
  assert.equal(new Set(games.map((g) => g.url)).size, games.length);
  for (const game of games) {
    assert.match(game.url, /^https:\/\/play\.google\.com\/store\/apps\/details\?id=[\w.]+$/);
    assert.ok(existsSync("public/arcade/games/" + game.id + ".webp"));
    assert.ok(existsSync("public/arcade/games/" + game.id + "-screen.webp"));
  }
});

test("the structured catalog matches the visible collection in order", () => {
  const [page] = JSON.parse(JSON.stringify(pageJsonLd("/")));
  const entries = page.mainEntity.itemListElement;
  assert.equal(page.mainEntity.numberOfItems, games.length);
  assert.equal(entries.length, games.length);
  games.forEach((game, i) => {
    assert.equal(entries[i].item.name, game.title);
    assert.equal(entries[i].item.url, game.url);
    assert.equal(entries[i].item["@type"], "VideoGame");
  });
});

test("service FAQs retain questions and answers while duplicate mobile copy is removed", () => {
  const { questions, content } = serviceCopy("service__rapid-prototyping");
  assert.equal(questions.length, 7);
  assert.ok(questions.every((q) => q.answer && q.question));
  assert.equal(content.filter((p) => p.text.startsWith("Rapid prototyping helps")).length, 1);
});

test("articles keep section anchors without a second title or old styles", () => {
  const article = articleContent(
    '<h1>Title</h1><style>p{color:red}</style><h2 id="intro">Intro</h2><p style="color:red">Text</p>',
  );
  assert.equal(article, '<h2 id="intro">Intro</h2><p>Text</p>');
});

test("the editor separates the welcome from platform copy and omits removed testimonials", () => {
  const fields = getPagemap("home");
  const welcome = fields.find((e) => e.label === "Welcome message");
  assert.ok(welcome?.value);
  assert.doesNotMatch(welcome.value, /mobile|html5|roblox|love making games/i);
  const process = fields.find((e) => e.label === "From idea to playable");
  assert.ok(process && /2–6 weeks/.test(process.value));
  assert.doesNotMatch(process.value, /\bAI\b/);
  assert.ok(fields.some((e) => e.label === "Coin hunt invitation" && /3 coins/.test(e.value)));
  assert.ok(fields.some((e) => e.label === "Roblox games intro"));
  assert.ok(!fields.some((e) => e.id === "e55" || e.id === "e56"));
});

test("each studio service has a distinct illustration and thumbnail", () => {
  const covers = services.map(({ slug }) => serviceArt(slug));
  assert.equal(new Set(covers.map((c) => c.src)).size, services.length);
  for (const { slug } of services) {
    const cover = serviceArt(slug);
    const thumbnail = serviceArt(slug, true);
    assert.ok(cover.alt);
    assert.notEqual(cover.src, thumbnail.src);
    assert.ok(existsSync("public" + cover.src));
    assert.ok(existsSync("public" + thumbnail.src));
  }
  assert.ok(existsSync("public" + serviceArt().src));
  assert.ok(existsSync("public/arcade/services/idea.webp"));
});

test("archive metadata lists only the articles displayed on that page", () => {
  const posts = getAllPosts();
  const start = BLOG_PAGE_SIZE;
  const [blog] = JSON.parse(JSON.stringify(pageJsonLd("/blog/page/2/")));
  const list = posts.slice(start, start * 2).filter((post) => !post.noindex);
  assert.deepEqual(
    blog.blogPost.map((post: { headline: string }) => post.headline),
    list.map((post) => post.title),
  );
  assert.equal(archiveUrl(2), "/blog/page/2/");
  assert.equal(archiveUrl(1, "game-tips"), "/category/game-tips/");
  assert.equal(archiveUrl(2, "game-tips"), "/category/game-tips/?page=2");
});
test("catalog entries, service pages and studio contact have matching structured identities", () => {
  const org = organizationJsonLd();
  for (const offer of org.hasOfferCatalog.itemListElement) {
    const [service] = JSON.parse(JSON.stringify(pageJsonLd(new URL(offer.itemOffered.url).pathname)));
    assert.equal(service["@id"], offer.itemOffered["@id"]);
    assert.equal(service.provider["@id"], org["@id"]);
  }
  const [contact] = JSON.parse(JSON.stringify(pageJsonLd("/contact-us/")));
  assert.equal(contact["@type"], "ContactPage");
  assert.equal(contact.mainEntity["@id"], org["@id"]);
  assert.doesNotMatch(JSON.stringify(org), /\bAI[- ]/i);
});
