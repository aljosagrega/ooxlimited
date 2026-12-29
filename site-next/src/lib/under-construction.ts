import { normalize, redirectFor } from "./redirectTable";

/**
 * Site-wide "under construction" switch. While true, the middleware answers every
 * public URL with the holding page below, except those in OPEN_PATHS; /admin and
 * /api keep working. Set UNDER_CONSTRUCTION=true to show the holding page.
 */
export const UNDER_CONSTRUCTION = process.env.UNDER_CONSTRUCTION === "true";

/** Served even while under construction: app stores and ad networks fetch these. */
const OPEN_PATHS = new Set(["/privacy/", "/terms-of-service/", "/app-ads.txt"]);

/** True for an open path, or an old URL that redirects to one (/privacy-policy/). */
export const isOpenPath = (pathname: string): boolean =>
  OPEN_PATHS.has(redirectFor(pathname)?.to ?? normalize(pathname));

export const UNDER_CONSTRUCTION_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>OOX Limited | Under construction</title>
<style>
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#111;color:#fff;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;text-align:center}
main{padding:2rem}
h1{margin:0 0 1rem;font-size:clamp(2rem,6vw,3.5rem);line-height:1.1}
p{margin:0;color:#bbb;font-size:1.125rem}
</style>
</head>
<body><main><h1>Under construction</h1><p>OOX Limited will be back soon.</p></main></body>
</html>`;
