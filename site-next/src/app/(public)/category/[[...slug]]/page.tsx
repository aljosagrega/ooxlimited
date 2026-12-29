import { archiveUrl, archiveDescription } from "@/lib/archive";
import { archiveJsonLd, renderJsonLd } from "@/lib/jsonLd";
import { SITE_URL } from "@/lib/siteUrl";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Journal } from "@/components/arcade/Journal";
import { BLOG_PAGE_SIZE } from "@/lib/blogRender";
import { filterPosts, getCategory, listCategories } from "@/lib/taxonomy";
import { getSiteSettings } from "@/lib/content";

/**
 * Category archive — the "Blog - otvara se kada se kliknu tagovi" design.
 *
 *   /category/                     all posts, filterable
 *   /category/<slug>/              one category
 *   ?cat=a&cat=b                   additional categories (OR), from the sidebar
 *   ?q=text                        search
 *   ?page=2                        paging
 *
 * Dynamic because it reads searchParams — deliberately kept to this one route
 * so the rest of the public site stays statically prerendered.
 */

type Props = {
  params: Promise<{ slug?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const asArray = (v: string | string[] | undefined): string[] =>
  v === undefined ? [] : Array.isArray(v) ? v : [v];

function slugOf(slug?: string[]): string | null {
  return slug && slug.length ? slug[0] : null;
}

async function archiveData({ params, searchParams }: Props) {
  const sp = await searchParams;
  const slugs = (await params).slug;
  const base = slugOf(slugs);
  const term = base ? getCategory(base) : null;
  if ((base && !term) || (slugs?.length ?? 0) > 1) notFound();
  const cats = [...new Set([...(term ? [term.slug] : []), ...asArray(sp.cat)])].filter((s) =>
    listCategories().some((c) => c.slug === s),
  );
  const q = String(sp.q ?? "").trim();
  const filtered = !!q || asArray(sp.cat).length > 0;
  const posts = filterPosts({ cats, q });
  const count = Math.max(1, Math.ceil(posts.length / BLOG_PAGE_SIZE));
  const page = Math.min(count, Math.max(1, parseInt(String(sp.page ?? "1"), 10) || 1));
  const canonical = archiveUrl(page, term?.slug);
  const title = q ? "Results for “" + q + "”" : (term?.name ?? "All posts");
  return { term, cats, q, filtered, posts, page, canonical, title };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { term, page, posts, filtered, canonical, title: label } = await archiveData(props);
  const title = [label, page > 1 ? "Page " + page : "", getSiteSettings().title].filter(Boolean).join(" | ");
  const description = archiveDescription(posts, page, term?.name);
  const indexable = !!term && !filtered;
  return {
    title,
    description,
    alternates: filtered ? undefined : { canonical: SITE_URL + canonical },
    robots: indexable
      ? { index: true, follow: true, "max-image-preview": "large" }
      : { index: false, follow: true },
    openGraph: {
      title,
      description,
      type: "website",
      images: ["/arcade/journal.webp"],
      url: SITE_URL + canonical,
    },
    twitter: { title, description, card: "summary_large_image", images: ["/arcade/journal.webp"] },
  };
}

export default async function CategoryArchive(props: Props) {
  const { term, cats, q, filtered, posts, page, canonical, title } = await archiveData(props);
  return (
    <>
      {term &&
        !filtered &&
        archiveJsonLd(canonical, posts, page, term.name).map((node, i) => (
          <script
            key={i}
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: renderJsonLd(node) }}
          />
        ))}
      <Journal archive posts={posts} cats={cats} q={q} title={title} page={page} />
    </>
  );
}
