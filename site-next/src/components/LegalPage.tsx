import type { Metadata } from "next";
import { getSiteSettings } from "@/lib/content";
import type { LegalDoc } from "@/lib/legalContent";
import { SITE_URL } from "@/lib/siteUrl";

/** Metadata for a legal page served at `path` (with trailing slash). */
export function legalMetadata(doc: LegalDoc, path: string): Metadata {
  const siteName = getSiteSettings().title;
  const title = `${doc.title} – ${siteName}`;
  const url = `${SITE_URL}${path}`;
  return {
    title,
    description: doc.metaDescription,
    alternates: { canonical: url },
    openGraph: {
      title,
      description: doc.metaDescription,
      url,
      type: "website",
      siteName,
      images: ["/arcade/cover.webp"],
    },
  };
}

/** A legal document rendered inside the site's real header and footer. */
export default function LegalPage({ doc }: { doc: LegalDoc }) {
  return (
    <article className="wrap prose section">
      <h1>{doc.title}</h1>
      <p>Last updated {doc.updated}</p>
      <div dangerouslySetInnerHTML={{ __html: doc.html }} />
    </article>
  );
}
