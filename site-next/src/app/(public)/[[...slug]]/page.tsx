import type { Metadata } from "next";
import Home from "@/components/arcade/Home";
import { About, Team, Profile, Services, ServiceDetail, Contact } from "@/components/arcade/Studio";
import { Article, Journal } from "@/components/arcade/Journal";
import { notFound } from "next/navigation";
import { routeKey } from "@/lib/frozen";
import { getPageEdits } from "@/lib/pageEdits";
import { blogPageCount } from "@/lib/blogRender";
import { archiveDescription } from "@/lib/archive";
import { serviceArt } from "@/lib/serviceArt";
import { studioImage } from "@/lib/studioContent";
import { TEAM_ROSTER_PATH } from "@/lib/teamGridRender";
import {
  getAllPages,
  getAllPosts,
  getServices,
  getPageByPath,
  getPost,
  getService,
  getTeamMember,
  getSiteSettings,
  postAuthorName,
} from "@/lib/content";
import { pageJsonLd, renderJsonLd } from "@/lib/jsonLd";
import { SITE_URL, canonicalUrl } from "@/lib/siteUrl";
import type { SeoFields } from "@/lib/types";

type Props = { params: Promise<{ slug?: string[] }> };

const pageCovers: Record<string, string> = {
  "/about-us/": "/arcade/about.webp",
  "/contact-us/": "/arcade/contact.webp",
  "/game-development-team/": "/arcade/crew.webp",
  "/blog/": "/arcade/journal.webp",
};

function pathFromSlug(slug?: string[]): string {
  if (!slug || slug.length === 0) return "/";
  return "/" + slug.join("/") + "/";
}

export function generateStaticParams() {
  const routes = new Set<string>(["/"]);
  for (const p of getAllPages()) routes.add(p.path);
  for (const s of getServices()) routes.add(`/service/${s.slug}/`);

  for (const p of getAllPosts()) routes.add("/" + p.slug + "/");
  for (let i = 2; i <= blogPageCount(); i++) routes.add("/blog/page/" + i + "/");
  // Render the roster and member URLs on demand from the live CMS.
  return [...routes]
    .filter((r) => r !== TEAM_ROSTER_PATH)
    .map((r) => ({ slug: r === "/" ? [] : r.replace(/^\/|\/$/g, "").split("/") }));
}

// NOTE: `dynamicParams` is deliberately left at its default (true).
//
// Setting it to false looks right — generateStaticParams knows every valid route
// — but it is incompatible with the admin. Every admin write calls
// `revalidatePath("/", "layout")`, which drops the prerendered pages for this
// whole segment; with dynamicParams:false there is no way to render them again,
// so Next raises `NoFallbackError` and *every* page 404s until the next deploy.
// Leaving it true lets an invalidated page re-render on demand. The cost is that
// unknown paths now reach the component, so `renderPage` below owns the 404s.
// Scheduled posts (published, future-dated — see content.isPostLive) have no
// event to push them live: nothing runs at their date. Re-rendering on an
// interval means a scheduled post appears within 5 minutes of its time without
// a deploy or an admin save. Admin writes still revalidate instantly on top.
export const revalidate = 300;

function seoFor(path: string): { seo: SeoFields; title: string } | null {
  const blog = path.match(/^\/blog\/page\/(\d+)\/$/);
  if (blog)
    return {
      seo: { metaDescription: archiveDescription(getAllPosts(), Number(blog[1])) },
      title: "Studio blog – Page " + blog[1],
    };
  const page = getPageByPath(path);
  if (page) return { seo: page, title: page.title };
  const postSlug = path.replace(/^\/|\/$/g, "");
  const post = getPost(postSlug);
  if (post) return { seo: post, title: post.title };
  const svc = path.match(/^\/service\/([^/]+)\/$/);
  if (svc) {
    const s = getService(svc[1]);
    if (s) return { seo: s, title: s.title };
  }
  const tm = path.match(/^\/team\/([^/]+)\/$/);
  if (tm) {
    const t = getTeamMember(tm[1]);
    if (t) {
      const role = t.position ? `${t.position} at OOX Limited` : "part of the OOX Limited team";
      return {
        seo: {
          metaDescription:
            `${t.name} is ${role} — a game and app development studio building mobile ` +
            `games, apps and playable prototypes from concept to launch.`,
        },
        title: [t.name, t.position].filter(Boolean).join(" • "),
      };
    }
  }
  return null;
}

/** Open Graph object type for a route: article for posts, profile for team. */
function ogTypeFor(path: string): "article" | "profile" | "website" {
  const slug = path.replace(/\//g, "");
  if (path.match(/^\/[^/]+\/$/) && getPost(slug)) return "article";
  if (path.match(/^\/team\/[^/]+\/$/)) return "profile";
  return "website";
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const path = pathFromSlug((await params).slug);
  const info = seoFor(path);
  const settings = getSiteSettings();
  const fallbackTitle = info?.title
    ? [info.title, ...(path === "/" || info.title.includes(settings.title) ? [] : [settings.title])].join(
        " – ",
      )
    : settings.title;

  // Per-page overrides set in /admin/pages win over the migrated record values.
  const pe = getPageEdits(routeKey(path));
  const seo: SeoFields = {
    ...(info?.seo ?? {}),
    ...(pe.__seoTitle ? { metaTitle: pe.__seoTitle } : {}),
    ...(pe.__seoDesc ? { metaDescription: pe.__seoDesc } : {}),
    ...(pe.__seoNoindex === "1" ? { noindex: true } : {}),
  };
  const canonical = canonicalUrl(path, seo.canonicalUrl);

  const post = getPost(path.replace(/\//g, ""));
  const ogType = ogTypeFor(path);
  const abs = (u: string) => (u.startsWith("http") ? u : `${SITE_URL}${u}`);
  const profile = path.match(/^\/team\/([^/]+)\/$/);
  const photo = profile && getTeamMember(profile[1])?.photo;
  const serviceSlug = path.match(/^\/service\/([^/]+)\/$/)?.[1];
  const fallbackImage =
    serviceSlug || path === "/services/"
      ? serviceArt(serviceSlug).src
      : photo?.url
        ? studioImage(photo.url)
        : path.startsWith("/blog/")
          ? pageCovers["/blog/"]
          : (pageCovers[path] ?? "/arcade/cover.webp");
  const ogImage = seo.ogImage
    ? abs(studioImage(seo.ogImage))
    : post?.featuredImage?.url
      ? abs(studioImage(post.featuredImage.url))
      : abs(fallbackImage);

  return {
    title: seo.metaTitle || fallbackTitle,
    description: seo.metaDescription || settings.tagline,
    alternates: { canonical },
    ...(seo.noindex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title: seo.ogTitle || seo.metaTitle || fallbackTitle,
      description: seo.ogDesc || seo.metaDescription || settings.tagline,
      url: canonical,
      siteName: settings.title,
      locale: "en_US",
      type: ogType,
      images: [ogImage],
      ...(ogType === "article" && post
        ? {
            publishedTime: post.date || undefined,
            modifiedTime: post.modified || post.date || undefined,
            authors: [postAuthorName(post) || settings.title],
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: seo.ogTitle || seo.metaTitle || fallbackTitle,
      description: seo.ogDesc || seo.metaDescription || settings.tagline,
      images: [ogImage],
    },
  };
}

function renderPage(path: string) {
  switch (path) {
    case "/":
      return <Home />;
    case "/services/":
      return <Services />;
    case "/about-us/":
      return <About />;
    case "/contact-us/":
      return <Contact />;
    case "/newsletter/":
      return <Contact newsletter />;
    case TEAM_ROSTER_PATH:
      return <Team />;
    case "/blog/":
      return <Journal posts={getAllPosts()} page={1} />;
  }
  const blog = path.match(/^\/blog\/page\/(\d+)\/$/);
  if (blog) {
    const page = Number(blog[1]);
    if (page < 2 || page > blogPageCount()) notFound();
    return <Journal posts={getAllPosts()} page={page} />;
  }
  const parts = path.slice(1, -1).split("/");
  if (parts.length === 2 && parts[0] === "service") {
    const service = getService(parts[1]);
    if (service) return <ServiceDetail service={service} />;
  }
  if (parts.length === 2 && parts[0] === "team") {
    const member = getTeamMember(parts[1]);
    if (member) return <Profile member={member} />;
  }
  if (parts.length === 1) {
    const post = getPost(parts[0]);
    if (post) return <Article post={post} />;
  }
  notFound();
}

export default async function CatchAll({ params }: Props) {
  const path = pathFromSlug((await params).slug);
  const page = renderPage(path);
  return (
    <>
      {pageJsonLd(path).map((node, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: renderJsonLd(node) }} />
      ))}
      {page}
    </>
  );
}
