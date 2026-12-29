import "server-only";
import * as cheerio from "cheerio";
import { getMenus, getSiteSettings } from "./content";
import type { MenuItem } from "./types";

/**
 * The header + footer markup is baked into every frozen page. This patches the
 * editable parts of it — nav menus, footer social links, contact email — from
 * the JSON store, so `/admin` edits take effect without re-freezing. Layout,
 * classes and styling are never touched.
 *
 * Runs on every route (see the catch-all page). Besides the store-driven edits
 * it always appends the footer's legal links row; nothing else is added.
 */
export function applyChromePatch(bodyHtml: string): string {
  const settings = getSiteSettings();
  const menus = getMenus();

  // The omero theme bakes a hidden "Sign in" modal into every page (see below).
  const hasLoginWidget = bodyHtml.includes('class="account-wrap');
  // The footer gets the legal links row appended (see below).
  const hasFooter = bodyHtml.includes('id="colophon"');

  // Cheap bail-out: only load cheerio if there's something to change.
  if (
    !hasLoginWidget &&
    !hasFooter &&
    !settings.socialLinks.length &&
    !menus.main.length &&
    !menus.footer.length
  ) {
    return bodyHtml;
  }

  const $ = cheerio.load(bodyHtml, {}, false);

  /* ---- dead WordPress login widget ------------------------------------- */
  // `.account-wrap` is a hidden username/password <form> posting to the
  // non-existent /wp-login.php, plus register / lost-password links whose
  // `redirect_to` param still carries the local dev origin
  // (http://localhost:8080/...). No trigger for it survives — the omero-login
  // script is dropped at freeze time. Remove it outright.
  if (hasLoginWidget) $(".account-wrap").remove();

  /* ---- footer social icons ------------------------------------------------ */
  // Elementor renders each as a.elementor-social-icon-<slug> in document order.
  const socialAnchors = $("a.elementor-social-icon").toArray();
  if (socialAnchors.length && settings.socialLinks.length) {
    settings.socialLinks.forEach((link, i) => {
      const a = socialAnchors[i];
      if (!a || !link.href) return;
      $(a).attr("href", link.href);
      $(a).find(".elementor-screen-only").text(link.label);
    });
    // Any leftover frozen icons beyond the configured list — leave as-is
    // (removing DOM nodes risks layout shift in the grid).
  }

  /* ---- nav menus -------------------------------------------------------- */
  // The header carries several copies of the primary menu (desktop HFE nav +
  // the mobile canvas menu); patch every one. The footer menu lives inside the
  // footer region only.
  patchMenus(
    $,
    'header .menu, .elementor-location-header .menu, .hfe-nav-menu .menu, .omero-menu-canvas .menu, nav.main-navigation ul.menu, ul[id^="menu-"]',
    menus.main,
  );
  patchMenus($, ".elementor-location-footer .menu, footer .menu, .site-footer .menu", menus.footer);

  /* ---- footer legal links ----------------------------------------------- */
  // The WordPress footer never linked a privacy policy or terms. Both are the
  // URLs given to the App Store and Google Play and must be reachable from
  // every page, so a row is appended inside the footer's closing strip (the
  // container of its last heading, "Building better games…"), which carries
  // the dark background; styled in frozenOverrides.ts under .oox-legal-links.
  const footer = $("footer#colophon").first();
  const strip = footer.find(".elementor-widget-heading").last().parent();
  const target = strip.length ? strip : footer.find(".footer-width-fixer").first();
  if (hasFooter && target.length && !footer.find(".oox-legal-links").length) {
    target.append(
      `<nav class="oox-legal-links" aria-label="Legal">` +
        `<span>&copy; ${new Date().getFullYear()} OOX Limited</span>` +
        `<a href="/privacy/">Privacy Policy</a>` +
        `<a href="/terms-of-service/">Terms of Service</a>` +
        // Reopens the consent banner (handled by components/CookieConsent.tsx).
        `<button type="button" data-oox-cookie-settings>Cookie settings</button>` +
        `</nav>`,
    );
  }

  // Legacy templates still contain the original WordPress contact address.
  $('a[href^="mailto:"]').each((_, link) => {
    const anchor = $(link);
    anchor.attr("href", "mailto:" + settings.contactEmail);
    if (anchor.text().includes("@")) anchor.text(settings.contactEmail);
  });

  return $.html();
}

/** Patch every frozen <ul> menu matched by `selector`. */
function patchMenus($: cheerio.CheerioAPI, selector: string, tree: MenuItem[]) {
  if (!tree.length) return;
  const seen = new Set<unknown>();
  $(selector).each((_, ul) => {
    // a nested submenu <ul> also matches `.menu` sometimes — skip if its parent
    // <li> is inside another matched menu (handled by that menu's child pass).
    if ($(ul).parents("li").length && $(ul).closest(".sub-menu, .elementor-nav-menu--dropdown").length) return;
    if (seen.has(ul)) return;
    seen.add(ul);
    patchOneMenu($, $(ul), tree);
  });
}

/** Rewrite one frozen <ul> menu's items in place from a tree. Only touches
 *  items that line up 1:1 by position; never adds/removes DOM. */
function patchOneMenu($: cheerio.CheerioAPI, ul: ReturnType<cheerio.CheerioAPI>, tree: MenuItem[]) {
  if (!ul.length) return;

  const topItems = ul.children("li").toArray();
  const flatTop = tree;

  topItems.forEach((li, i) => {
    const item = flatTop[i];
    if (!item) return;
    const anchor = $(li).children("a").first();
    if (!anchor.length) return;
    if (item.url) anchor.attr("href", item.url);
    const titleSpan = anchor.find(".menu-title").first();
    if (titleSpan.length) titleSpan.text(item.label);
    else if (!anchor.children().length) anchor.text(item.label);

    // one level of submenu
    const sub = $(li).children("ul").first();
    if (sub.length && item.children.length) {
      sub.children("li").toArray().forEach((subLi, j) => {
        const child = item.children[j];
        if (!child) return;
        const subA = $(subLi).children("a").first();
        if (!subA.length) return;
        if (child.url) subA.attr("href", child.url);
        const st = subA.find(".menu-title").first();
        if (st.length) st.text(child.label);
        else if (!subA.children().length) subA.text(child.label);
      });
    }
  });
}
