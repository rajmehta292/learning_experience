import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import test from "node:test";

const root = fileURLToPath(new URL("../", import.meta.url));
const courseKeys = new Set([
  "id", "homeHref", "title", "shortTitle", "kicker", "level", "estimate",
  "tip", "badge", "badgeTitle", "nextSteps", "modules", "glossary", "references",
]);
const lessonKeys = new Set([
  "id", "title", "subtitle", "takeaway", "duration", "body", "code", "codeLabel",
  "quiz", "mission",
]);

async function findCourseScripts(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const groups = await Promise.all(entries.map(async (entry) => {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) return findCourseScripts(file);
    return entry.isFile() && (entry.name.endsWith("-course.js") ||
      entry.name === "learning-studio.js" || entry.name === "starter-course.js")
      ? [file]
      : [];
  }));
  return groups.flat();
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validateCourse(course, file) {
  const issues = [];
  const label = path.relative(root, file);
  if (!isRecord(course)) return [label + ": window.COURSE must be an object"];
  for (const key of Object.keys(course)) {
    if (!courseKeys.has(key)) issues.push(label + ": undocumented course property " + key);
  }
  if (typeof course.id !== "string" || !/^[a-z0-9-]+$/.test(course.id)) {
    issues.push(label + ": id must be lowercase kebab-case");
  }
  if (typeof course.title !== "string" || !course.title.trim()) issues.push(label + ": title is required");
  if (!Array.isArray(course.modules) || course.modules.length === 0) {
    issues.push(label + ": at least one module is required");
    return issues;
  }

  const lessonIds = new Set();
  for (const [moduleIndex, module] of course.modules.entries()) {
    const moduleLabel = label + " module " + (moduleIndex + 1);
    if (!isRecord(module)) {
      issues.push(moduleLabel + ": module must be an object");
      continue;
    }
    for (const key of Object.keys(module)) {
      if (!["title", "lessons"].includes(key)) issues.push(moduleLabel + ": undocumented property " + key);
    }
    if (typeof module.title !== "string" || !module.title.trim()) issues.push(moduleLabel + ": title is required");
    if (!Array.isArray(module.lessons) || module.lessons.length === 0) {
      issues.push(moduleLabel + ": at least one lesson is required");
      continue;
    }

    for (const lesson of module.lessons) {
      const lessonLabel = label + " lesson " + (lesson?.id ?? "(missing id)");
      if (!isRecord(lesson)) {
        issues.push(moduleLabel + ": every lesson must be an object");
        continue;
      }
      for (const key of Object.keys(lesson)) {
        if (!lessonKeys.has(key)) issues.push(lessonLabel + ": undocumented property " + key);
      }
      for (const field of ["id", "title", "subtitle", "body"]) {
        if (typeof lesson[field] !== "string" || !lesson[field].trim()) {
          issues.push(lessonLabel + ": " + field + " is required");
        }
      }
      if (typeof lesson.id === "string") {
        if (!/^[a-z0-9-]+$/.test(lesson.id)) issues.push(lessonLabel + ": id must be lowercase kebab-case");
        if (lessonIds.has(lesson.id)) issues.push(lessonLabel + ": duplicate lesson id in course");
        lessonIds.add(lesson.id);
      }
      if (lesson.quiz !== undefined) {
        const quiz = lesson.quiz;
        if (!isRecord(quiz) || typeof quiz.question !== "string" ||
            typeof quiz.explanation !== "string" || !Array.isArray(quiz.choices) ||
            quiz.choices.length < 2 || !Number.isInteger(quiz.answer) ||
            quiz.answer < 0 || quiz.answer >= quiz.choices.length ||
            quiz.choices.some((choice) => typeof choice !== "string")) {
          issues.push(lessonLabel + ": quiz choices and answer must be valid");
        }
      }
      if (lesson.mission !== undefined) {
        const mission = lesson.mission;
        if (!isRecord(mission) || typeof mission.title !== "string" ||
            typeof mission.text !== "string" || !Array.isArray(mission.steps) ||
            mission.steps.some((step) => typeof step !== "string")) {
          issues.push(lessonLabel + ": mission fields must be valid");
        }
      }
    }
  }

  if (course.glossary !== undefined && (!Array.isArray(course.glossary) ||
      course.glossary.some((term) => !isRecord(term) ||
        typeof term.term !== "string" || typeof term.definition !== "string"))) {
    issues.push(label + ": glossary entries need term and definition strings");
  }
  if (course.references !== undefined && (!Array.isArray(course.references) ||
      course.references.some((reference) => {
        if (!isRecord(reference) || typeof reference.title !== "string" ||
            typeof reference.url !== "string") return true;
        try {
          return !["https:", "http:"].includes(new URL(reference.url).protocol);
        } catch {
          const target = path.resolve(path.dirname(file), reference.url);
          const relative = path.relative(root, target);
          return relative === ".." || relative.startsWith(".." + path.sep) ||
            path.isAbsolute(relative) || !existsSync(target);
        }
      }))) {
    issues.push(label + ": references need a title and valid HTTP(S) or in-project URL");
  }
  return issues;
}

test("authored course objects follow the shared course contract", async (t) => {
  const roots = ["courses", "docker", "git", "studio"];
  const groups = await Promise.all(roots.map((folder) => findCourseScripts(path.join(root, folder))));
  const files = groups.flat().sort();
  const courseIds = new Set();
  const coursesById = new Map();
  const globalLessonIds = new Set();
  assert.equal(files.length, 12, "expected ten subject courses, the Studio course, and starter template");

  for (const file of files) {
    await t.test(path.relative(root, file), async () => {
      const source = await readFile(file, "utf8");
      const sandbox = { window: {} };
      new vm.Script(source, { filename: file }).runInNewContext(sandbox, { timeout: 1000 });
      const course = sandbox.window.COURSE;
      assert.deepEqual(validateCourse(course, file), []);
      assert.ok(!courseIds.has(course.id), "duplicate course id: " + course.id);
      courseIds.add(course.id);
      coursesById.set(course.id, course);
      for (const module of course.modules) {
        for (const lesson of module.lessons) {
          assert.ok(!globalLessonIds.has(lesson.id), "lesson id must be globally unique: " + lesson.id);
          globalLessonIds.add(lesson.id);
        }
      }
    });
  }

  const catalog = JSON.parse(await readFile(path.join(root, "ATLAS_CATALOG.json"), "utf8"));
  const manifest = catalog.courses;
  assert.ok(Array.isArray(manifest), "catalog needs a course progress manifest");
  assert.equal(manifest.length, 10);
  const readyPaths = new Set(catalog.domains.flatMap((domain) =>
    domain.topics.filter((topic) => topic.status === "ready").map((topic) => topic.coursePath),
  ));
  const manifestPaths = new Set(manifest.map((course) => course.path));
  assert.equal(manifestPaths.size, manifest.length, "course paths in the manifest must be unique");
  assert.deepEqual([...manifestPaths].sort(), [...readyPaths].sort(),
    "manifest paths must exactly match ready atlas course paths");
  for (const entry of manifest) {
    assert.match(entry.id, /^[a-z0-9-]+$/);
    assert.ok(Number.isInteger(entry.lessonCount) && entry.lessonCount > 0,
      "course lessonCount must be a positive integer: " + entry.id);
    const course = coursesById.get(entry.id);
    assert.ok(course, "manifest references unknown course id: " + entry.id);
    const lessonCount = course.modules.reduce((count, module) => count + module.lessons.length, 0);
    assert.equal(entry.lessonCount, lessonCount, "lesson count drift for " + entry.id);
  }
});
