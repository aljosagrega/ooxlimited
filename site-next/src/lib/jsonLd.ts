import "server-only";
import games from "@/data/games.json";
import { company } from "./company";
import { SITE_URL } from "./siteUrl";
import { studioImage, textContent, articleContent } from "./studioContent";
import { serviceArt } from "./serviceArt";
import { pagePosts } from "./archive";
import type { Post } from "./types";
import {
  getSiteSettings,
  getPageByPath,
  getPost,
  getService,
  getTeamMember,
  getServices,
  getAllPosts,
  getTeam,
  postAuthorName,
} from "./content";

/**
 * Structured data (schema.org / JSON-LD) for the public site.
 *
 * The frozen WordPress markup carried a Yoast `@graph` in its <head>, but the
 * renderer strips non-JS <script> tags (see lib/frozen.ts), so none of it
 * reaches the page. These builders reproduce the useful parts from the JSON
 * content store instead, so the graph stays correct as the admin edits data.
 *
 * Nothing here renders visibly — emitted as <script type="application/ld+json">
 * by the layout (Organization + WebSite, site-wide) and the catch-all route
 * (page-specific nodes).
 */

const ORG_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;

/** Absolutise a site-relative path ("/wp-content/…" → "https://…/wp-content/…"). */
function abs(url: string | undefined | null): string | undefined {
  if (!url) return undefined;
  if (/^https?:\/\//i.test(url)) return url;
  return `${SITE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

/** JSON.stringify with `<` escaped, per the Next.js JSON-LD guidance. */
export function renderJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function organizationJsonLd() {
  const s = getSiteSettings();
  const services = getServices();
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORG_ID,
    name: s.title,
    legalName: company.name,
    address: company.address,
    identifier: {
      "@type": "PropertyValue",
      propertyID: "Irish company registration number",
      value: company.registrationNumber,
    },
    url: `${SITE_URL}/`,
    logo: {
      "@type": "ImageObject",
      url: abs("/arcade/logo.png"),
      width: 256,
      height: 256,
    },
    image: abs("/arcade/cover.webp"),
    description:
      "OOX Limited builds mobile, HTML5 and Roblox games with rapid prototyping and full-cycle development.",
    email: company.email,

    knowsAbout: [
      "Mobile game development",
      "HTML5 game development",
      "Roblox game development",
      "Game prototyping",
      "App development",
      "Unity development",
      ...services.map((svc) => svc.title),
    ],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      "@id": SITE_URL + "/services/#studio-services",
      name: "Game development services",
      itemListElement: services
        .filter((s) => !s.noindex)
        .map((s) => ({
          "@type": "Offer",
          itemOffered: {
            "@type": "Service",
            "@id": SITE_URL + "/service/" + s.slug + "/#service",
            name: s.title,
            url: SITE_URL + "/service/" + s.slug + "/",
          },
        })),
    },
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      email: company.email,
      url: `${SITE_URL}/contact-us/`,
      availableLanguage: ["English"],
    },
    sameAs: [
      ...s.socialLinks.map((l) => l.href).filter(Boolean),
      "https://play.google.com/store/apps/dev?id=5494676111427282329",
    ],
  };
}

export function websiteJsonLd() {
  const s = getSiteSettings();
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: `${SITE_URL}/`,
    name: s.title,
    description: s.tagline,
    publisher: { "@id": ORG_ID },
    inLanguage: "en-US",
  };
}

interface Crumb {
  name: string;
  path: string;
}

function breadcrumbJsonLd(crumbs: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: `${SITE_URL}${c.path}`,
    })),
  };
}

/**
 * Page-specific JSON-LD nodes for a route. Returns an array of graph objects
 * (each rendered as its own <script>). Empty for routes with nothing to add
 * beyond the site-wide Organization / WebSite.
 */
export function pageJsonLd(path: string): unknown[] {
  const url = `${SITE_URL}${path}`;
  const out: unknown[] = [];

  if (path === "/") {
    return [
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "@id": url + "#home",
        url,
        name: "OOX Limited | Mobile, HTML5 & Roblox Game Development",
        description: getPageByPath("/")?.metaDescription,
        primaryImageOfPage: { "@type": "ImageObject", url: abs("/arcade/islands.webp") },
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": ORG_ID },
        mainEntity: {
          "@type": "ItemList",
          "@id": url + "#games",
          name: "OOX Limited games on Google Play",
          numberOfItems: games.length,
          itemListElement: games.map((game, index) => ({
            "@type": "ListItem",
            position: index + 1,
            item: {
              "@type": "VideoGame",
              "@id": url + "#game-" + game.id,
              gamePlatform: "Android",
              genre: game.category,
              name: game.title,
              url: game.url,
              description: game.description,
              image: abs("/arcade/games/" + game.id + ".webp"),
              operatingSystem: "Android",
              publisher: { "@id": ORG_ID },
            },
          })),
        },
      },
    ];
  }

  // Blog post: /<slug>/
  const postSlug = path.replace(/^\/|\/$/g, "");
  const post = postSlug && !postSlug.includes("/") ? getPost(postSlug) : null;
  if (post) {
    const byline = postAuthorName(post);
    const words = textContent(articleContent(post.bodyHtml || ""))
      .split(/\s+/)
      .filter(Boolean).length;
    const image = post.featuredImage?.url
      ? {
          "@type": "ImageObject",
          url: abs(studioImage(post.featuredImage.url)),
          ...(post.featuredImage.alt ? { caption: post.featuredImage.alt } : {}),
        }
      : abs("/arcade/cover.webp");
    out.push({
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      "@id": `${url}#article`,
      isPartOf: { "@id": WEBSITE_ID },
      mainEntityOfPage: url,
      headline: post.title,
      description: post.metaDescription || post.excerpt || undefined,
      datePublished: post.date || undefined,
      dateModified: post.modified || post.date || undefined,
      author:
        byline && byline !== getSiteSettings().title
          ? { "@type": "Person", name: byline }
          : { "@type": "Organization", "@id": ORG_ID, name: getSiteSettings().title, url: SITE_URL + "/" },
      publisher: { "@id": ORG_ID },
      image,
      ...(words ? { wordCount: words } : {}),
      ...(post.categories?.length ? { articleSection: post.categories.map((c) => c.name) } : {}),
      ...(post.tags?.length ? { keywords: post.tags.map((t) => t.name).join(", ") } : {}),
      inLanguage: "en-US",
    });
    out.push(
      breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Blog", path: "/blog/" },
        { name: post.title, path },
      ]),
    );
    return out;
  }

  // Service: /service/<slug>/
  const svcMatch = path.match(/^\/service\/([^/]+)\/$/);
  if (svcMatch) {
    const svc = getService(svcMatch[1]);
    if (svc) {
      out.push({
        "@context": "https://schema.org",
        "@type": "Service",
        "@id": `${url}#service`,
        name: svc.title,
        image: abs(serviceArt(svc.slug).src),
        description: svc.metaDescription || svc.excerpt || undefined,
        serviceType: svc.title,
        provider: { "@id": ORG_ID },
        areaServed: "Worldwide",
        url,
      });
      out.push(
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Services", path: "/services/" },
          { name: svc.title, path },
        ]),
      );
    }
    return out;
  }

  // Team member: /team/<slug>/
  const teamMatch = path.match(/^\/team\/([^/]+)\/$/);
  if (teamMatch) {
    const member = getTeamMember(teamMatch[1]);
    if (member) {
      // Publish only the studio contact on the organization, not individual inboxes.
      const social = Object.values(member.socials || {}).filter(
        (u): u is string => typeof u === "string" && /^https?:\/\//.test(u) && !/themelexus/i.test(u),
      );
      out.push({
        "@context": "https://schema.org",
        "@type": "Person",
        "@id": `${url}#person`,
        name: member.name,
        mainEntityOfPage: {
          "@type": "ProfilePage",
          "@id": url,
          url,
          name: member.name,
          mainEntity: { "@id": url + "#person" },
        },
        jobTitle: member.position || member.job || undefined,
        worksFor: { "@id": ORG_ID },
        image: member.photo?.url ? abs(studioImage(member.photo.url)) : undefined,
        ...(member.skills?.length ? { knowsAbout: member.skills } : {}),
        ...(social.length ? { sameAs: social } : {}),
        url,
      });
      out.push(
        breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Our Team", path: "/game-development-team/" },
          { name: member.name, path },
        ]),
      );
    }
    return out;
  }

  const listing = path.match(/^\/blog\/(?:page\/(\d+)\/)?$/);
  if (listing) return archiveJsonLd(path, getAllPosts(), Number(listing[1] || 1), "Studio blog");

  const page = getPageByPath(path);
  if (page && !page.isFront) {
    const types: Record<string, string> = {
      "/about-us/": "AboutPage",
      "/contact-us/": "ContactPage",
      "/services/": "CollectionPage",
      "/game-development-team/": "CollectionPage",
    };
    const entity =
      path === "/services/"
        ? { "@id": url + "#studio-services" }
        : path === "/game-development-team/"
          ? {
              "@type": "ItemList",
              itemListElement: getTeam().map((m, i) => ({
                "@type": "ListItem",
                position: i + 1,
                item: {
                  "@type": "Person",
                  "@id": SITE_URL + "/team/" + m.slug + "/#person",
                  url: SITE_URL + "/team/" + m.slug + "/",
                  name: m.name,
                  jobTitle: m.position,
                },
              })),
            }
          : { "@id": ORG_ID };
    out.push({
      "@context": "https://schema.org",
      "@type": types[path] || "WebPage",
      "@id": url + "#page",
      url,
      name: page.title,
      description: page.metaDescription,
      isPartOf: { "@id": WEBSITE_ID },
      mainEntity: entity,
    });
    out.push(
      breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: page.title, path },
      ]),
    );
  }
  return out;
}

// Use the same slice as the server-rendered article grid.
export function archiveJsonLd(path: string, posts: Post[], page: number, title: string) {
  const url = SITE_URL + path;
  const name = page > 1 ? title + " · Page " + page : title;
  const category = path.startsWith("/category/");
  const items = pagePosts(posts, page)
    .filter((p) => !p.noindex)
    .map((p) => ({
      "@type": "BlogPosting",
      "@id": SITE_URL + "/" + p.slug + "/#article",
      headline: p.title,
      url: SITE_URL + "/" + p.slug + "/",
      datePublished: p.date || undefined,
    }));
  const crumbs = [{ name: "Home", path: "/" }];
  if (path !== "/blog/") crumbs.push({ name: "Studio blog", path: "/blog/" });
  crumbs.push({ name, path });
  return [
    {
      "@context": "https://schema.org",
      "@type": category ? "CollectionPage" : "Blog",
      "@id": url + "#blog",
      url,
      name,
      isPartOf: { "@id": WEBSITE_ID },
      publisher: { "@id": ORG_ID },
      inLanguage: "en-US",
      ...(category ? { hasPart: items } : { blogPost: items }),
    },
    breadcrumbJsonLd(crumbs),
  ];
}
