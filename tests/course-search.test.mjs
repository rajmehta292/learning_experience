import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

const [searchSource, engine, styles] = await Promise.all([
  readFile(new URL("../shared/course-search.js", import.meta.url), "utf8"),
  readFile(new URL("../shared/course-engine.js", import.meta.url), "utf8"),
  readFile(new URL("../shared/course.css", import.meta.url), "utf8"),
]);

function loadSearch() {
  const sandbox = { window: {} };
  new vm.Script(searchSource).runInNewContext(sandbox);
  return sandbox.window.LearningCourseSearch.searchLessons;
}

test("lesson search is case-insensitive and scans the documented fields", () => {
  const search = loadSearch();
  const lessons = [
    { id: "a", title: "Container image", module: { title: "Docker basics" } },
    { id: "b", title: "Build workflow", module: { title: "Images" }, objective: "Understand layers" },
    { id: "c", title: "Release", module: { title: "Operations" }, takeaway: "Use tags carefully" },
  ];
  assert.deepEqual(JSON.parse(JSON.stringify(search(lessons, "DOCKER").items.map((item) => item.id))), ["a"]);
  assert.deepEqual(JSON.parse(JSON.stringify(search(lessons, "layers").items.map((item) => item.id))), ["b"]);
  assert.deepEqual(JSON.parse(JSON.stringify(search(lessons, "tags carefully").items.map((item) => item.id))), ["c"]);
  assert.deepEqual(JSON.parse(JSON.stringify(search(lessons, "   "))), { items: [], total: 0 });
});

test("lesson search returns an accurate count and enforces the result cap", () => {
  const search = loadSearch();
  const lessons = Array.from({ length: 12 }, (_, index) => ({
    id: "lesson-" + index,
    title: "Networking " + index,
    module: { title: "Foundations" },
  }));
  const result = search(lessons, "networking", 8);
  assert.equal(result.total, 12);
  assert.equal(result.items.length, 8);
  assert.deepEqual(JSON.parse(JSON.stringify(search(lessons, "networking", 0))),
    { items: lessons.slice(0, 8), total: 12 });
});

test("Quick Find announces results, exposes expanded state, and clears with Escape", () => {
  assert.match(engine, /aria-controls="search-results" aria-expanded="false"/);
  assert.match(engine, /id="search-announcement" role="status" aria-live="polite" aria-atomic="true"/);
  assert.match(engine, /LearningCourseSearch\.searchLessons\(allLessons,query,8\)/);
  assert.match(engine, /No matching lessons\. Try another keyword\./);
  assert.match(engine, /setAttribute\('aria-expanded','false'\)/);
  assert.match(engine, /event\.key==='Escape'&&input\.value/);
  assert.match(engine, /<button type="button" class="search-result"/);
  assert.match(styles, /\.sr-only\{/);
});
