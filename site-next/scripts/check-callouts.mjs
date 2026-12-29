// Run against a production build with node scripts/check-callouts.mjs [base URL].
import assert from "node:assert/strict";
import { load } from "cheerio";
import { chromium } from "playwright";

const baseURL = process.argv[2] || "http://localhost:3000";
const sitemap = await fetch(new URL("/sitemap.xml", baseURL));
assert.equal(sitemap.status, 200);
const $ = load(await sitemap.text(), { xml: true });
const paths = $("url > loc")
  .toArray()
  .map((el) => new URL($(el).text()).pathname);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage({ baseURL, reducedMotion: "reduce" });
  const checked = new Set();
  for (const path of paths) {
    const response = await page.goto(path, { waitUntil: "domcontentloaded" });
    assert.equal(response.status(), 200, path);
    const banner = page.locator(".callout");
    if (!(await banner.count())) continue;
    await banner.scrollIntoViewIfNeeded();
    await banner.locator("img").evaluate((image) => image.decode());
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await banner.locator(".btn").getAttribute("href"), "/contact-us/", path);

    const widths = path === "/" ? [320, 390, 620, 621, 768, 1024, 1060, 1061, 1280, 1540] : [390, 768, 1540];
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      const issue = await banner.evaluate((element) => {
        const box = element.getBoundingClientRect();
        const rect = (selector) => element.querySelector(selector).getBoundingClientRect();
        const art = rect("img");
        const title = rect("h2");
        const text = rect("p");
        const button = rect(".btn");
        if (Math.abs(art.left - box.left) > 1 || Math.abs(art.top - box.top) > 1) return "displaced art";
        if (button.left < box.left || button.right > box.right || button.bottom + 9 > box.bottom)
          return "clipped button";
        if (innerWidth <= 620) {
          if (art.bottom > title.top || text.bottom > button.top) return "overlapping mobile rows";
        } else {
          if (art.right > title.left || Math.abs(art.bottom - box.bottom) > 1) return "misaligned artwork";
          if (innerWidth <= 1060) {
            if (button.left < art.right || button.top < text.bottom) return "misplaced tablet button";
          } else if (
            button.left < text.right ||
            Math.abs(button.top + button.bottom - box.top - box.bottom) > 2
          )
            return "misplaced desktop button";
        }
      });
      assert.ok(!issue, `${path} at ${width}px: ${issue}`);
    }
    checked.add(path);
  }
  for (const path of ["/", "/services/", "/about-us/", "/game-development-team/"]) {
    assert.ok(checked.has(path), "Missing project banner on " + path);
  }
  console.log(`Checked ${checked.size} project banners across ${paths.length} sitemap pages.`);
} finally {
  await browser.close();
}
