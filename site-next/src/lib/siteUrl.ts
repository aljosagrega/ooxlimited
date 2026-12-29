export const SITE_URL = (process.env.SITE_URL || "https://ooxlimited.com").replace(/\/+$/, "");

// The sitemap and page metadata must agree even if a CMS field is mistyped.
export function canonicalUrl(path: string, override?: string) {
  const fallback = SITE_URL + path;
  if (!override?.trim()) return fallback;
  try {
    const url = new URL(override, SITE_URL);
    if (!["http:", "https:"].includes(url.protocol)) return fallback;
    url.hash = "";
    return url.href;
  } catch {
    return fallback;
  }
}
