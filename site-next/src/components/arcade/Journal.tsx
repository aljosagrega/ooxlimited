import Link from "next/link";
import StudioImage from "./StudioImage";
import { ArrowLeft, ArrowRight, Search } from "lucide-react";
import type { Post } from "@/lib/types";
import { postAuthorName } from "@/lib/content";
import { categoryHref, listCategories } from "@/lib/taxonomy";
import { articleContent, textContent } from "@/lib/studioContent";
import { BLOG_PAGE_SIZE } from "@/lib/blogRender";
import { archiveUrl, pagePosts } from "@/lib/archive";
import { PageIntro } from "./Studio";
import { ContactCallout } from "./Home";

function date(value: string) {
  return new Date(value).toLocaleDateString("en-GB", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function Journal({
  posts,
  page,
  q = "",
  cats = [],
  archive = false,
  title,
}: {
  posts: Post[];
  page: number;
  q?: string;
  cats?: string[];
  archive?: boolean;
  title?: string;
}) {
  const count = Math.ceil(posts.length / BLOG_PAGE_SIZE);
  function href(i: number) {
    if (!archive || (!q && cats.length <= 1)) return archiveUrl(i, cats[0]);
    const query = new URLSearchParams();
    if (q) query.set("q", q);
    cats.forEach((c) => query.append("cat", c));
    query.set("page", String(i));
    return "/category/?" + query;
  }
  return (
    <>
      {archive ? (
        <PageIntro title={title ?? "All posts"} />
      ) : (
        <PageIntro
          title={
            <>
              Studio <span>blog</span>
            </>
          }
          art="journal"
        >
          <p>How we test new game ideas, build prototypes, and decide what’s fun enough to ship.</p>
        </PageIntro>
      )}
      <section className="wrap section">
        <form className="post-search" action="/category/" method="get">
          <label className="search">
            <Search size={20} />
            <input
              type="search"
              aria-label="Search posts"
              placeholder="Search posts"
              name="q"
              defaultValue={q}
            />
          </label>
          <button className="round" aria-label="Search">
            <ArrowRight />
          </button>
          <details open={!!cats.length}>
            <summary>Topics</summary>
            <div>
              {listCategories().map((c) => (
                <label key={c.slug}>
                  <input type="checkbox" name="cat" value={c.slug} defaultChecked={cats.includes(c.slug)} />
                  {c.name}
                </label>
              ))}
              <button className="plain">
                Apply filters <ArrowRight size={18} />
              </button>
            </div>
          </details>
          {archive && <Link href="/blog/">Clear filters</Link>}
        </form>
        <div className="posts">
          {pagePosts(posts, page).map((post, i) => (
            <Link key={post.slug} href={"/" + post.slug + "/"}>
              <StudioImage
                thumbnail
                sizes="(max-width: 620px) 90vw, (max-width: 1020px) 44vw, 420px"
                loading={i < 3 ? "eager" : "lazy"}
                alt={post.featuredImage?.alt || ""}
                width={720}
                height={405}
                src={post.featuredImage?.url || "/arcade/cover.webp"}
              />
              <time dateTime={post.date}>{date(post.date)}</time>
              <h2>{post.title}</h2>
              <p>{textContent(post.excerpt)}</p>
            </Link>
          ))}
        </div>
        {!posts.length && (
          <p>
            No articles matched.{" "}
            <Link className="plain" href="/blog/">
              See all articles
            </Link>
          </p>
        )}
        {count > 1 && (
          <nav className="numbers" aria-label="Blog pages">
            {Array.from({ length: count }, (_, i) => (
              <Link
                key={i}
                className="round"
                href={href(i + 1)}
                aria-current={i + 1 === page ? "page" : undefined}
              >
                {i + 1}
              </Link>
            ))}
          </nav>
        )}
      </section>
    </>
  );
}

export function Article({ post }: { post: Post }) {
  return (
    <>
      <article className="wrap prose section">
        <Link className="plain" href="/blog/">
          <ArrowLeft size={18} />
          Studio blog
        </Link>
        <h1>{post.title}</h1>
        <p>
          {postAuthorName(post) || "OOX Limited"} · <time dateTime={post.date}>{date(post.date)}</time>
        </p>
        {post.featuredImage && (
          <StudioImage
            sizes="(max-width: 900px) 90vw, 840px"
            loading="eager"
            width={1000}
            height={560}
            src={post.featuredImage.url}
            alt={post.featuredImage.alt || ""}
          />
        )}
        <div dangerouslySetInnerHTML={{ __html: articleContent(post.bodyHtml) }} />
        <div className="genres">
          {post.categories.map((c) => (
            <Link className="plain" href={categoryHref(c.slug)} key={c.slug}>
              {c.name}
            </Link>
          ))}
        </div>
      </article>
      <ContactCallout />
    </>
  );
}
