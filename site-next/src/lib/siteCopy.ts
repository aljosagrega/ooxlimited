import "server-only";
import pages from "@/data/pages.json";
import services from "@/data/services.json";
import previous from "./previousSiteCopy.json";
import type { Page, Service } from "./types";

// Releases link to persistent CMS files. Apply the redesigned copy only to
// unedited fields from the previous release, without writing to shared data.
const defaults = [...pages, ...services];

export function siteCopy<T extends Page | Service>(row: T): T {
  if (!Object.hasOwn(previous, row.slug)) return row;
  const original = previous[row.slug as keyof typeof previous];
  const current = defaults.find((item) => item.id === row.id && item.slug === row.slug);
  if (!current) return row;
  const result = { ...row };
  if ("title" in original && row.title === original.title) result.title = current.title;
  if (
    "excerpt" in original &&
    "excerpt" in result &&
    "excerpt" in current &&
    result.excerpt === original.excerpt
  )
    result.excerpt = current.excerpt;
  if ("metaTitle" in original && row.metaTitle === original.metaTitle) {
    result.metaTitle = current.metaTitle;
    if (row.metaTitleRaw === original.metaTitle) result.metaTitleRaw = current.metaTitleRaw;
  }
  if ("metaDescription" in original && row.metaDescription === original.metaDescription)
    result.metaDescription = current.metaDescription;
  return result;
}
