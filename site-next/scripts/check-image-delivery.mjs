// Run against a production build with node scripts/check-image-delivery.mjs [base URL].
import assert from "node:assert/strict";
import { chromium } from "playwright";

const baseURL = process.argv[2] || "http://localhost:3000";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({
      baseURL,
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
      deviceScaleFactor: width === 390 ? 2 : 1,
    });
    const images = [];
    page.on("request", (request) => {
      if (request.resourceType() === "image") images.push(new URL(request.url()).pathname);
    });
    const checkArtwork = async (selector, name, suffix = ".avif") => {
      const image = page.locator(selector);
      await image.scrollIntoViewIfNeeded();
      await image.evaluate((img) => img.decode());
      const expected = "/arcade/optimized/" + name + suffix;
      assert.equal(new URL(await image.evaluate((img) => img.currentSrc)).pathname, expected);
      assert.deepEqual(
        images.filter((url) => url.includes("/" + name)),
        [expected],
      );
    };

    await page.goto("/", { waitUntil: "networkidle" });
    await checkArtwork(".landscape img", "islands", width === 390 ? "-mobile.avif" : ".avif");
    assert.ok(!images.includes("/arcade/pug.webp"));
    await page.locator(".find-0").click();
    await page.waitForFunction(() =>
      performance.getEntriesByType("resource").some((e) => e.name.endsWith("/arcade/pug.webp")),
    );
    await page.goto("/about-us/");
    await checkArtwork(".page-intro .art-print img", "about");
    await page.locator(".anniversary-link").click();
    assert.equal(await page.locator("#anniversary b").innerText(), "2026");
    assert.equal(await page.locator(".anniversary-photo").count(), 0);
    assert.ok(!images.some((url) => url.includes("anniversary-2026")));
    await page.close();
    console.log("Responsive artwork and on-demand downloads passed at", width, "px");
  }
} finally {
  await browser.close();
}
