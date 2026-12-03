import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const [engine, styles] = await Promise.all([
  readFile(new URL("../shared/course-engine.js", import.meta.url), "utf8"),
  readFile(new URL("../shared/course.css", import.meta.url), "utf8"),
]);

test("course navigation uses semantic, keyboard-operable controls", () => {
  assert.match(engine, /<nav class="side-nav" id="side-nav" aria-label="Course lessons">/);
  assert.match(engine, /<button type="button" class="module-heading"/);
  assert.match(engine, /data-first-lesson=/);
  assert.match(engine, /aria-label="Open first mission in /);
  assert.match(engine, /<button type="button" class="lesson-link /);
  assert.match(engine, /aria-current="/);
  assert.doesNotMatch(engine, /<div class="module-heading"/);
});

test("mobile map state and navigation focus are announced and recoverable", () => {
  assert.match(engine, /aria-controls="sidebar" aria-expanded="false"/);
  assert.match(engine, /setAttribute\('aria-expanded',String\(expanded\)\)/);
  assert.match(engine, /e\.key==='Escape'.*menuButton\.focus\(\)/);
  assert.match(engine, /heading\.tabIndex=-1;heading\.focus\(\{preventScroll:true\}\)/);
  assert.match(styles, /\.module-heading:focus-visible,.lesson-link:focus-visible,.mobile-menu:focus-visible/);
});
