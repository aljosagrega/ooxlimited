import { test } from "node:test";
import assert from "node:assert/strict";
import { isOpenPath } from "./under-construction";

test("only the legal pages and app-ads.txt bypass the holding page", () => {
  for (const p of ["/privacy/", "/privacy", "/terms-of-service/", "/app-ads.txt", "/privacy-policy/", "/terms/"]) {
    assert.equal(isOpenPath(p), true, p);
  }
  for (const p of ["/", "/blog/", "/privacy/x/", "/sitemap.xml", "/ads.txt"]) {
    assert.equal(isOpenPath(p), false, p);
  }
});
