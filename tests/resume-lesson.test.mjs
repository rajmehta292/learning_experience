import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

const [progressSource, engine] = await Promise.all([
  readFile(new URL("../shared/progress-state.js", import.meta.url), "utf8"),
  readFile(new URL("../shared/course-engine.js", import.meta.url), "utf8"),
]);

test("lesson start precedence is URL hash, saved lesson, then first lesson", () => {
  const sandbox = { window: {} };
  new vm.Script(progressSource).runInNewContext(sandbox);
  const select = sandbox.window.LearningProgress.selectInitialLesson;
  const lessons = ["first-lesson", "saved-lesson", "linked-lesson"];
  assert.equal(select("linked-lesson", "saved-lesson", lessons, "first-lesson"), "linked-lesson");
  assert.equal(select("removed-lesson", "saved-lesson", lessons, "first-lesson"), "saved-lesson");
  assert.equal(select("removed-lesson", "also-removed", lessons, "first-lesson"), "first-lesson");
  assert.equal(select("removed-lesson", "also-removed", ["other"], "first-lesson"), null);
});

test("course runtime reads and updates a separate last-lesson key", () => {
  assert.match(engine, /const lastLessonKey='learning-hub:last-lesson:'\+course\.id/);
  assert.match(engine, /localStorage\.getItem\(lastLessonKey\)/);
  assert.match(engine, /selectInitialLesson\(location\.hash\.slice\(1\),savedLessonId,validLessonIds/);
  assert.match(engine, /localStorage\.setItem\(lastLessonKey,found\.id\)/);
  assert.match(engine, /history\.replaceState\(null,'','#'\+encodeURIComponent\(id\)\)/);
});
