import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const [html, app, styles] = await Promise.all([
  readFile(new URL("../index.html", import.meta.url), "utf8"),
  readFile(new URL("../atlas-app.js", import.meta.url), "utf8"),
  readFile(new URL("../shared/atlas.css", import.meta.url), "utf8"),
]);

test("atlas search and filter controls expose their state and result target", () => {
  assert.match(html, /id="catalog-search"[^>]*aria-label="Search learning topics" aria-controls="catalog-grid"/);
  assert.match(html, /id="result-count" role="status" aria-live="polite" aria-atomic="true"/);
  assert.match(html, /data-filter="all" aria-pressed="true" aria-controls="catalog-grid"/);
  assert.match(html, /data-filter="ready" aria-pressed="false" aria-controls="catalog-grid"/);
  assert.match(html, /data-filter="mapped" aria-pressed="false" aria-controls="catalog-grid"/);
  assert.match(html, /id="clear-catalog" aria-label="Clear search and topic filters"/);
});

test("filter state stays synchronized and clear returns focus to search", () => {
  assert.match(app, /function updateFilterButtons\(\).*setAttribute\('aria-pressed',String\(selected\)\)/);
  assert.match(app, /filter=b\.dataset\.filter;updateFilterButtons\(\);renderCatalog\(\)/);
  assert.match(app, /getElementById\('clear-catalog'\)\.addEventListener\('click',\(\)=>\{input\.value='';filter='all';updateFilterButtons\(\);renderCatalog\(\);input\.focus\(\)\}\)/);
  assert.match(styles, /\.catalog-search:focus-within/);
  assert.match(styles, /\.filter-chip:focus-visible,.catalog-reset:focus-visible/);
});
