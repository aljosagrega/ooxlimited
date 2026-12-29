import type { MetadataRoute } from "next";
import { getAllPages, getAllPosts, getServices, getTeam } from "@/lib/content";
import { routeKey } from "@/lib/frozen";
import { getAllPageEdits } from "@/lib/pageEdits";
import { redirectFor } from "@/lib/redirectTable";
import { archiveUrl } from "@/lib/archive";
import { BLOG_PAGE_SIZE } from "@/lib/blogRender";
import { listCategories } from "@/lib/taxonomy";
import type { SeoFields } from "@/lib/types";

import { SITE_URL, canonicalUrl } from "@/lib/siteUrl";

// Live CMS content can differ from the build-time data.
export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const edits = getAllPageEdits();
  const out: MetadataRoute.Sitemap = [];
  function add(path: string, seo: SeoFields = {}, lastModified?: string) {
    const url = SITE_URL + path;
    const pathname = new URL(url).pathname;
    if (redirectFor(pathname) || seo.noindex || edits[routeKey(pathname)]?.__seoNoindex === "1") return;
    if (canonicalUrl(path, seo.canonicalUrl) !== url) return;
    out.push(lastModified ? { url, lastModified } : { url });
  }
  for (const p of getAllPages()) add(p.path, p);
  for (const s of getServices()) add("/service/" + s.slug + "/", s);
  for (const t of getTeam()) add("/team/" + t.slug + "/");
  const posts = getAllPosts();
  for (const p of posts) add("/" + p.slug + "/", p, p.modified || p.date);
  for (let n = 2; n <= Math.ceil(posts.length / BLOG_PAGE_SIZE); n++) add(archiveUrl(n));
  for (const term of listCategories()) {
    for (let n = 1; n <= Math.ceil(term.count / BLOG_PAGE_SIZE); n++) add(archiveUrl(n, term.slug));
  }
  add("/privacy/");
  add("/terms-of-service/");
  return out;
}
