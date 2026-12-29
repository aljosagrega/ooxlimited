import "server-only";
import { company } from "./company";
import { siteCopy } from "./siteCopy";
import { readArray, readObject, writeData } from "./jsonStore";
import type {
  Author, Menus, Page, Post, Redirect, Service, SiteSettings, TeamMember,
} from "./types";

/* --------------------------------------------------------------- posts ---- */

/** A post is public unless explicitly unpublished. Migrated posts carry no
 *  `published` field and are treated as live.
 *
 *  A published post dated in the future is *scheduled*: it stays off the public
 *  site until its date passes. Nothing pushes it live at that moment — the
 *  catch-all route revalidates on an interval (see its `revalidate` export), so
 *  a scheduled post appears within one revalidation window of its date. */
export function isPostLive(p: Post, now: Date = new Date()): boolean {
  if (p.published === false) return false;
  return !isScheduled(p, now);
}

/** Published, but dated in the future — not public yet. */
export function isScheduled(p: Post, now: Date = new Date()): boolean {
  if (p.published === false || !p.date) return false;
  const t = +new Date(p.date);
  return Number.isFinite(t) && t > +now;
}

/** Public post list. Drafts and not-yet-due scheduled posts are excluded
 *  unless asked for. */
export function getAllPosts(includeDrafts = false): Post[] {
  const rows = readArray<Post>("posts").sort((a, b) => +new Date(b.date) - +new Date(a.date));
  // NOT `rows.filter(isPostLive)`: filter passes the index as the second
  // argument, which would land in `now` and treat every dated post as scheduled.
  const now = new Date();
  return includeDrafts ? rows : rows.filter((p) => isPostLive(p, now));
}
export function getPost(slug: string): Post | null {
  return getAllPosts().find((p) => p.slug === slug) ?? null;
}
export function getPostByOldSlug(slug: string): Post | null {
  return getAllPosts().find((p) => p.oldSlugs?.includes(slug)) ?? null;
}
export function savePosts(rows: Post[]): void {
  writeData("posts", rows);
}

/** Display byline for a post: the linked Author record, else the legacy name. */
export function postAuthorName(p: Post): string {
  if (p.authorId) return getAuthor(p.authorId)?.name || p.author || "";
  return p.author || "";
}

/* ------------------------------------------------------------- authors ---- */

export function getAuthors(): Author[] {
  return readArray<Author>("authors");
}
export function getAuthor(id: number): Author | null {
  return getAuthors().find((a) => Number(a.id) === Number(id)) ?? null;
}
export function saveAuthors(rows: Author[]): void {
  writeData("authors", rows);
}

/* ---------------------------------------------------------------- team ---- */

// Production keeps a separate CMS roster across releases. Apply removals at
// the public read boundary without replacing newer entries or admin history.
const retiredProfiles = new Set(["srdan-radujko", "ozren-kolaic"]);

export function getTeam(): TeamMember[] {
  return readArray<TeamMember>("team")
    .filter((member) => !retiredProfiles.has(member.slug))
    .sort((a, b) => a.ord - b.ord);
}
export function getTeamMember(slug: string): TeamMember | null {
  return getTeam().find((t) => t.slug === slug) ?? null;
}
export function saveTeam(rows: TeamMember[]): void {
  writeData("team", rows);
}

/* ------------------------------------------------------------ services ---- */

export function getServices(): Service[] {
  return readArray<Service>("services").map(siteCopy).sort((a, b) => a.ord - b.ord);
}
export function getService(slug: string): Service | null {
  return getServices().find((s) => s.slug === slug) ?? null;
}
export function saveServices(rows: Service[]): void {
  writeData("services", rows);
}

/* --------------------------------------------------------------- pages ---- */

export function getAllPages(): Page[] {
  return readArray<Page>("pages").map(siteCopy);
}
export function getPageByPath(path: string): Page | null {
  const norm = path === "/" ? "/" : path.endsWith("/") ? path : `${path}/`;
  return getAllPages().find((p) => p.path === norm) ?? null;
}
export function savePages(rows: Page[]): void {
  writeData("pages", rows);
}

/* --------------------------------------------------------------- menus ---- */

export function getMenus(): Menus {
  return readObject<Menus>("menus", { main: [], footer: [] });
}
export function saveMenus(m: Menus): void {
  writeData("menus", m);
}

/* ------------------------------------------------------------ settings ---- */

const SETTINGS_DEFAULTS: SiteSettings = {
  title: "OOX Limited",
  tagline: "Game & App Development Studio",
  contactEmail: company.email,
  contactRecipients: [company.email],
  mailFromName: "OOX Limited",
  mailchimpListId: "",
  gaId: "",
  headScripts: "",
  socialLinks: [],
};

export function getSiteSettings(): SiteSettings {
  return readObject<SiteSettings>("siteSettings", SETTINGS_DEFAULTS);
}
export function saveSiteSettings(partial: Partial<SiteSettings>): SiteSettings {
  const merged = { ...getSiteSettings(), ...partial };
  writeData("siteSettings", merged);
  return merged;
}

/* ----------------------------------------------------------- redirects ---- */

export function getRedirects(): Redirect[] {
  return readArray<Redirect>("redirects");
}

/* --------------------------------------------------------- submissions ---- */

export interface Submission {
  id: number;
  createdAt: string;
  kind: "contact" | "newsletter";
  handled?: boolean;
  email: string;
  name?: string;
  message?: string;
  optIn?: boolean;
  emailStatus?: "sent" | "failed" | "skipped";
  ip?: string;
  note?: string;
}

export function getSubmissions(): Submission[] {
  return readArray<Submission>("submissions");
}
export function saveSubmissions(rows: Submission[]): void {
  writeData("submissions", rows);
}
export function recordSubmission(
  data: Omit<Submission, "id" | "createdAt">,
): Submission {
  const rows = getSubmissions();
  const id = rows.reduce((max, r) => Math.max(max, Number(r.id) || 0), 0) + 1;
  const row: Submission = { id, createdAt: new Date().toISOString(), ...data };
  rows.push(row);
  saveSubmissions(rows);
  return row;
}
export function setSubmissionEmailStatus(id: number, emailStatus: Submission["emailStatus"]): void {
  const rows = getSubmissions();
  const row = rows.find((r) => Number(r.id) === id);
  if (!row) return;
  row.emailStatus = emailStatus;
  saveSubmissions(rows);
}
