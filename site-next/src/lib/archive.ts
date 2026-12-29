import "server-only";
import { BLOG_PAGE_SIZE } from "./blogRender";
import { type Post } from "./types";

export function archiveUrl(page: number, category?: string) {
  if (category) return "/category/" + category + "/" + (page > 1 ? "?page=" + page : "");
  return page === 1 ? "/blog/" : "/blog/page/" + page + "/";
}

export function pagePosts(posts: Post[], page: number) {
  return posts.slice((page - 1) * BLOG_PAGE_SIZE, page * BLOG_PAGE_SIZE);
}

export function archiveDescription(posts: Post[], page: number, category?: string) {
  const first = pagePosts(posts, page)[0];
  const label = category || "game development";
  const summary = "Read " + label + " articles from OOX Limited" + (page > 1 ? ", page " + page : "");
  if (!first) return summary + ".";
  const title = first.title.replace(/\s+[|–—].*$/, "");
  return summary + ". Start with “" + title + "”.";
}
