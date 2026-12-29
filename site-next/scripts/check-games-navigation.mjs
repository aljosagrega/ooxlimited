// Run against a built site with node scripts/check-games-navigation.mjs [base URL].
import assert from "node:assert/strict";
import { chromium } from "playwright";

const baseURL = process.argv[2] || "http://localhost:3000";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  for (const width of [390, 768, 1440]) {
    const mobile = width < 901;
    const page = await browser.newPage({
      baseURL,
      viewport: { width, height: 900 },
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: "reduce",
    });
    const activate = (element) => (mobile ? element.tap() : element.click());
    const games = page.locator("#games");
    async function checkLink(link) {
      await activate(link);
      await page.waitForURL("**/#games");
      await page.waitForFunction(
        () => {
          const heading = document.querySelector("#games-heading");
          if (!heading) return false;
          const top = heading.getBoundingClientRect().top;
          return top >= 0 && top < 120;
        },
        undefined,
        { timeout: 5000 },
      );
      assert.equal(await page.locator("#main-menu.is-open").count(), 0);
      await games
        .locator(".cards img")
        .first()
        .evaluate((image) => image.decode());
    }
    async function activateMenuLink() {
      if (mobile) await activate(page.getByRole("button", { name: "Open menu" }));
      await checkLink(page.locator("#main-menu").getByRole("link", { name: "Games", exact: true }));
    }
    await page.goto("/");
    await activateMenuLink();
    // Repeated clicks with the same fragment must still scroll to the games.
    await page.evaluate(() => window.scrollTo(0, 0));
    await activateMenuLink();
    await checkLink(page.locator("footer").getByRole("link", { name: "Games", exact: true }));
    await checkLink(page.getByRole("link", { name: "Explore games" }));
    await page.goto("/about-us/");
    await activateMenuLink();
    await page.close();
    console.log("Games links passed at", width, "px");
  }
} finally {
  await browser.close();
}
