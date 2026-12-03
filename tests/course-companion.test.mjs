import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import vm from "node:vm";

const root = fileURLToPath(new URL("../", import.meta.url));
const labSource = await readFile(path.join(root, "shared", "course-labs.js"), "utf8");
const engineSource = await readFile(path.join(root, "shared", "course-engine.js"), "utf8");
const companionSource = await readFile(path.join(root, "shared", "course-companion.js"), "utf8");

const courses = {
  "python-foundations": "courses/python/python-course.js",
  "javascript-web": "courses/javascript/javascript-course.js",
  "dsa-foundations": "courses/dsa/dsa-course.js",
  "web-foundations": "courses/web-foundations/web-course.js",
  "data-science-ml": "courses/data-science-ml/data-science-course.js",
  "linux-devops": "courses/linux-devops/linux-course.js",
  "sql-databases": "courses/sql-databases/sql-course.js",
  "docker-complete": "docker/docker-course.js",
  "git-field-guide": "git/git-course.js",
};

async function loadCourse(id, file) {
  const sandbox = { window: {} };
  new vm.Script(await readFile(path.join(root, file), "utf8"), { filename: file }).runInNewContext(sandbox);
  new vm.Script(labSource, { filename: "shared/course-labs.js" }).runInNewContext(sandbox);
  new vm.Script(companionSource, { filename: "shared/course-companion.js" }).runInNewContext(sandbox);
  return sandbox.window.COURSE;
}

test("every coding path has a structured scenario lab catalog", async () => {
  let total = 0;
  for (const [id, file] of Object.entries(courses)) {
    const course = await loadCourse(id, file);
    assert.equal(course.id, id);
    assert.ok(Array.isArray(course.labs) && course.labs.length >= 9, id + " needs a broad lab matrix");
    const labIds = new Set();
    for (const lab of course.labs) {
      assert.ok(!labIds.has(lab.id), "duplicate lab id: " + lab.id);
      labIds.add(lab.id);
      for (const field of ["id", "title", "scenario", "verify", "rollback", "offlineAlternative"]) {
        assert.equal(typeof lab[field], "string", id + " lab " + lab.id + " needs " + field);
        assert.ok(lab[field].trim(), id + " lab " + lab.id + " needs nonempty " + field);
      }
      assert.ok(Array.isArray(lab.steps) && lab.steps.length >= 3);
      assert.ok(Array.isArray(lab.failureModes) && lab.failureModes.length >= 2);
      assert.ok(Array.isArray(lab.coverage) && lab.coverage.length >= 2);
      total++;
    }
  }
  assert.equal(total, 87);
});

test("companion is bounded, optional, and wired before the course engine", async () => {
  assert.match(engineSource, /LearningCompanion\.mount/);
  assert.match(engineSource, /LearningCompanion\.update/);
  assert.match(engineSource, /onOpenLabs:openLabs/);
  assert.match(companionSource, /LEARNING_AI_ADAPTER/);
  assert.match(companionSource, /learning-hub:companion:/);
  assert.match(companionSource, /No AI provider is configured/);

  const pages = [
    "courses/python/index.html",
    "courses/javascript/index.html",
    "courses/dsa/index.html",
    "courses/web-foundations/index.html",
    "courses/data-science-ml/index.html",
    "courses/linux-devops/index.html",
    "courses/sql-databases/index.html",
    "docker/index.html",
    "git/index.html",
    "courses/math-foundations/index.html",
  ];
  for (const file of pages) {
    const html = await readFile(path.join(root, file), "utf8");
    assert.ok(html.indexOf("course-companion.js") >= 0, file + " must load the companion");
    assert.ok(html.indexOf("course-companion.js") < html.indexOf("course-engine.js"),
      file + " must load companion before engine");
  }
});
