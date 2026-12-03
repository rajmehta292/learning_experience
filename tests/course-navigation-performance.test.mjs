import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = await readFile(new URL("../shared/course-engine.js", import.meta.url), "utf8");
const navBuilder = source.match(/function buildNav\(\)\{([\s\S]*?)\n  \}/)?.[1] || "";
const lessonRenderer = source.match(/function renderLesson\(item\)\{([\s\S]*?)\n  function missionMarkup/)?.[1] || "";
const lessonTransition = source.match(/function go\(id\)\{([\s\S]*?)\n  function toggleDone/)?.[1] || "";
const completionTransition = source.match(/function toggleDone\(id,quiet\)\{([\s\S]*?)\n  function updateProgress/)?.[1] || "";
const storageSync = source.match(/function syncProgressFromStorage\(event\)\{([\s\S]*?)\n  function bindGlobal/)?.[1] || "";

test("lesson navigation caches buttons once per full navigation render", () => {
  assert.match(navBuilder, /lessonButtons=new Map\(\[\.\.\.nav\.querySelectorAll\('\[data-lesson\]'\)\]/);
  assert.match(navBuilder, /activeLessonButton=lessonButtons\.get\(current\.id\)/);
  assert.match(navBuilder, /lessonButtons\.forEach\(b=>b\.addEventListener/);
  assert.ok(navBuilder, "buildNav function must be present");
});

test("lesson-only transitions update old/new active buttons without rebuilding navigation", () => {
  assert.ok(lessonTransition, "go function must be present");
  assert.doesNotMatch(lessonTransition, /buildNav\(/);
  assert.match(lessonTransition, /activeLessonButton\.classList\.remove\('active'\)/);
  assert.match(lessonTransition, /lessonButtons\.get\(found\.id\)/);
  assert.match(lessonTransition, /activeLessonButton\.classList\.add\('active'\)/);
  assert.match(lessonTransition, /setAttribute\('aria-current','false'\)/);
  assert.match(lessonTransition, /setAttribute\('aria-current','step'\)/);
  assert.match(lessonTransition, /heading\.focus\(\{preventScroll:true\}\)/);
  assert.doesNotMatch(lessonRenderer, /querySelectorAll\('\.lesson-link'\)/);
});

test("state changes keep full navigation rebuilds for completion indicators", () => {
  assert.match(completionTransition, /buildNav\(\)/);
  assert.match(storageSync, /buildNav\(\)/);
});
