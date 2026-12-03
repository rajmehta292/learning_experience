import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const engine = await readFile(new URL("../shared/course-engine.js", import.meta.url), "utf8");

test("course runtime listens only to relevant storage changes and normalizes updates", () => {
  assert.match(engine, /window\.addEventListener\('storage',syncProgressFromStorage\)/);
  assert.match(engine, /isRelevantStorageEvent\(event\.key,key\)/);
  assert.match(engine, /event\.newValue===null/);
  assert.match(engine, /LearningProgress\.isSupported\(updated\)/);
  assert.match(engine, /LearningProgress\.normalize\(updated,validLessonIds,validCheckIds\)/);
});

test("cross-tab updates refresh the active view without forcing lesson navigation", () => {
  assert.match(engine, /if\(activeUtilityView\)showView\(activeUtilityView\);else renderLesson\(current\)/);
  assert.match(engine, /buildNav\(\);[\s\S]*?updateProgress\(\);/);
  assert.match(engine, /Course progress updated in another tab/);
});
