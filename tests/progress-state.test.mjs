import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import test from "node:test";

const root = fileURLToPath(new URL("../", import.meta.url));
const helperFile = path.join(root, "shared", "progress-state.js");
const helperSource = await readFile(helperFile, "utf8");

function normalize(saved, lessonIds, checkIds) {
  const sandbox = { window: {} };
  new vm.Script(helperSource, { filename: helperFile }).runInNewContext(sandbox);
  return JSON.parse(JSON.stringify(
    sandbox.window.LearningProgress.normalize(saved, lessonIds, checkIds),
  ));
}

async function findEnginePages(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const groups = await Promise.all(entries.map(async (entry) => {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) return findEnginePages(file);
    if (!entry.isFile() || entry.name !== "index.html") return [];
    const html = await readFile(file, "utf8");
    return html.includes("course-engine.js") ? [file] : [];
  }));
  return groups.flat();
}

test("legacy progress migrates to a safe versioned state", () => {
  const saved = {
    completed: ["lesson-a", "lesson-a", "unknown", 4],
    checks: {
      "lesson-a:0": true,
      "lesson-a:1": false,
      "lesson-a:2": "yes",
      "unknown:0": true,
    },
  };
  const result = normalize(saved, ["lesson-a", "lesson-b"], ["lesson-a:0", "lesson-a:1"]);
  assert.deepEqual(result, {
    version: 1,
    completed: ["lesson-a"],
    checks: { "lesson-a:0": true, "lesson-a:1": false },
  });
  assert.equal(saved.version, undefined, "normalization must not mutate the stored object");
});

test("corrupt, wrong-shaped, and unsupported-version progress normalizes safely", () => {
  const empty = { version: 1, completed: [], checks: {} };
  for (const saved of [null, [], "bad", { completed: {} }, { version: 7, completed: ["lesson-a"] }]) {
    assert.deepEqual(normalize(saved, ["lesson-a"], ["lesson-a:0"]), empty);
  }
});

test("version compatibility is explicit and atlas summaries can normalize without a lesson map", () => {
  const sandbox = { window: {} };
  new vm.Script(helperSource, { filename: helperFile }).runInNewContext(sandbox);
  const api = sandbox.window.LearningProgress;
  assert.equal(api.isSupported({ completed: [] }), true);
  assert.equal(api.isSupported({ version: 1, completed: [] }), true);
  assert.equal(api.isSupported({ version: 2, completed: [] }), false);
  assert.equal(api.isRelevantStorageEvent("learning-hub:docker", "learning-hub:docker"), true);
  assert.equal(api.isRelevantStorageEvent("learning-hub:git", "learning-hub:docker"), false);
  assert.equal(api.isRelevantStorageEvent(null, "learning-hub:docker"), true);
  assert.deepEqual(normalize({ completed: ["a", "a", 2] }), {
    version: 1,
    completed: ["a"],
    checks: {},
  });
});

test("progress writes report storage failures and leave session state available", () => {
  const state = { version: 1, completed: ["lesson-a"], checks: { "lesson-a:0": true } };
  const original = JSON.stringify(state);
  const savedValues = new Map();
  const successfulSandbox = { window: { localStorage: {
    setItem(key, value) { savedValues.set(key, value); },
  } } };
  new vm.Script(helperSource, { filename: helperFile }).runInNewContext(successfulSandbox);
  const successfulApi = successfulSandbox.window.LearningProgress;
  assert.equal(successfulApi.saveProgress("learning-hub:docker", state, true), "saved");
  assert.deepEqual(JSON.parse(savedValues.get("learning-hub:docker")), state);
  assert.equal(successfulApi.saveMessage("saved", "Mission cleared"), "Mission cleared");

  const failingSandbox = { window: { localStorage: {
    setItem() { throw new Error("QuotaExceededError"); },
  } } };
  new vm.Script(helperSource, { filename: helperFile }).runInNewContext(failingSandbox);
  assert.equal(failingSandbox.window.LearningProgress.saveProgress("learning-hub:docker", state, true), "unavailable");
  assert.match(failingSandbox.window.LearningProgress.saveMessage("unavailable"), /could not be saved in browser storage/);
  assert.equal(JSON.stringify(state), original, "a failed write must not discard in-memory progress");

  const inaccessibleWindow = {};
  Object.defineProperty(inaccessibleWindow, "localStorage", { get() { throw new Error("SecurityError"); } });
  const inaccessibleSandbox = { window: inaccessibleWindow };
  new vm.Script(helperSource, { filename: helperFile }).runInNewContext(inaccessibleSandbox);
  assert.equal(inaccessibleSandbox.window.LearningProgress.saveProgress("learning-hub:docker", state, true), "unavailable");

  let writes = 0;
  const unsupportedSandbox = { window: { localStorage: {
    setItem() { writes++; },
  } } };
  new vm.Script(helperSource, { filename: helperFile }).runInNewContext(unsupportedSandbox);
  assert.equal(unsupportedSandbox.window.LearningProgress.saveProgress("learning-hub:docker", state, false), "unsupported");
  assert.match(unsupportedSandbox.window.LearningProgress.saveMessage("unsupported"), /newer version/);
  assert.equal(writes, 0, "unsupported progress versions must not be overwritten");
});

test("course runtime translates failed progress writes into a clear warning", async () => {
  const engine = await readFile(path.join(root, "shared", "course-engine.js"), "utf8");
  assert.match(engine, /LearningProgress\.saveProgress\(key,state,canWriteState\)/);
  assert.match(engine, /LearningProgress\.saveMessage\(status,successMessage\)/);
  assert.match(helperSource, /Progress changed in this tab, but could not be saved in browser storage/);
  assert.match(helperSource, /Saved progress uses a newer version/);
});

test("atlas and every course load the progress helper before the app consumer", async () => {
  const atlas = await readFile(path.join(root, "index.html"), "utf8");
  assert.ok(atlas.indexOf("progress-state.js") >= 0);
  assert.ok(atlas.indexOf("progress-state.js") < atlas.indexOf("atlas-app.js"));

  const pages = await findEnginePages(root);
  assert.equal(pages.length, 11);
  for (const file of pages) {
    const html = await readFile(file, "utf8");
    const scripts = [...html.matchAll(/<script\s+src="([^"]+)"/g)].map((match) => match[1]);
    const helperIndex = scripts.findIndex((src) => src.includes("progress-state.js"));
    const transferIndex = scripts.findIndex((src) => src.includes("progress-transfer.js"));
    const searchIndex = scripts.findIndex((src) => src.includes("course-search.js"));
    const engineIndex = scripts.findIndex((src) => src.includes("course-engine.js"));
    assert.ok(helperIndex >= 0, path.relative(root, file) + " must load progress-state.js");
    assert.ok(helperIndex < engineIndex, path.relative(root, file) + " must load helper before engine");
    assert.ok(transferIndex > helperIndex && transferIndex < engineIndex,
      path.relative(root, file) + " must load transfer helper before engine");
    assert.ok(searchIndex > transferIndex && searchIndex < engineIndex,
      path.relative(root, file) + " must load search helper before engine");
    const helperTarget = path.resolve(path.dirname(file), scripts[helperIndex]);
    assert.ok(helperTarget.startsWith(root), "helper path must stay within the project");
  }
});
