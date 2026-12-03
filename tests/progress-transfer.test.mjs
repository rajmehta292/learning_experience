import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

const [progressSource, transferSource] = await Promise.all([
  readFile(new URL("../shared/progress-state.js", import.meta.url), "utf8"),
  readFile(new URL("../shared/progress-transfer.js", import.meta.url), "utf8"),
]);

function loadTransfer() {
  const sandbox = { window: {} };
  new vm.Script(progressSource).runInNewContext(sandbox);
  new vm.Script(transferSource).runInNewContext(sandbox);
  return sandbox.window.LearningProgressTransfer;
}

function plain(value) {
  return JSON.parse(JSON.stringify(value));
}

test("progress export round-trips versioned course state", () => {
  const transfer = loadTransfer();
  const exported = transfer.createExport("docker-complete", {
    version: 1,
    completed: ["docker-start", "docker-start"],
    checks: { "docker-start:0": true, "bad:0": "yes" },
  }, "2026-12-03T00:00:00.000Z");
  const envelope = JSON.parse(exported);
  assert.equal(envelope.format, "learning-experience-progress");
  assert.equal(envelope.version, 1);
  assert.equal(envelope.courseId, "docker-complete");
  assert.equal(envelope.exportedAt, "2026-12-03T00:00:00.000Z");
  assert.deepEqual(envelope.progress, {
    version: 1,
    completed: ["docker-start"],
    checks: { "docker-start:0": true },
  });
  const imported = transfer.parseImport(exported, "docker-complete",
    ["docker-start", "docker-next"], ["docker-start:0"]);
  assert.deepEqual(plain(imported.progress), envelope.progress);
});

test("progress import rejects malformed, mismatched, oversized, and unsupported files", () => {
  const transfer = loadTransfer();
  const valid = JSON.parse(transfer.createExport("docker-complete", {
    version: 1, completed: [], checks: {},
  }));
  assert.throws(() => transfer.parseImport("{", "docker-complete"), /valid JSON/);
  assert.throws(() => transfer.parseImport("{}", "docker-complete"), /not a Learning Experience/);
  assert.throws(() => transfer.parseImport(JSON.stringify({ ...valid, courseId: "git-field-guide" }),
    "docker-complete"), /export for this course/);
  assert.throws(() => transfer.parseImport(JSON.stringify({ ...valid, version: 2 }),
    "docker-complete"), /newer format/);
  assert.throws(() => transfer.parseImport(JSON.stringify({ ...valid, progress: { version: 1 } }),
    "docker-complete"), /missing required course data/);
  assert.throws(() => transfer.parseImport("x".repeat(transfer.MAX_IMPORT_BYTES + 1),
    "docker-complete"), /too large/);
});

test("import filters unknown IDs and merges progress without undoing checked work", () => {
  const transfer = loadTransfer();
  const exported = transfer.createExport("docker-complete", {
    version: 1,
    completed: ["lesson-b", "unknown"],
    checks: { "lesson-a:0": false, "lesson-a:1": true, "unknown:0": true },
  });
  const imported = transfer.parseImport(exported, "docker-complete",
    ["lesson-a", "lesson-b"], ["lesson-a:0", "lesson-a:1", "lesson-b:0"]);
  assert.deepEqual(plain(imported.progress), {
    version: 1,
    completed: ["lesson-b"],
    checks: { "lesson-a:0": false, "lesson-a:1": true },
  });
  const merged = transfer.merge({
    version: 1,
    completed: ["lesson-a"],
    checks: { "lesson-a:0": true, "lesson-a:1": false },
  }, imported.progress, ["lesson-a", "lesson-b"], ["lesson-a:0", "lesson-a:1", "lesson-b:0"]);
  assert.deepEqual(plain(merged), {
    version: 1,
    completed: ["lesson-a", "lesson-b"],
    checks: { "lesson-a:0": true, "lesson-a:1": true },
  });
});

test("course runtime presents local progress transfer controls", async () => {
  const engine = await readFile(new URL("../shared/course-engine.js", import.meta.url), "utf8");
  assert.match(engine, /data-progress-action="export"/);
  assert.match(engine, /data-progress-action="import"/);
  assert.match(engine, /id="progress-import-file" type="file" accept="application\/json,\.json"/);
  assert.match(engine, /file\.size>window\.LearningProgressTransfer\.MAX_IMPORT_BYTES/);
  assert.match(engine, /LearningProgressTransfer\.parseImport\(await file\.text\(\),course\.id/);
  assert.match(engine, /LearningProgressTransfer\.merge\(state,imported\.progress/);
});
