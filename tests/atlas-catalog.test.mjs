import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = fileURLToPath(new URL("../", import.meta.url));

function projectFile(relativePath) {
  assert.equal(typeof relativePath, "string", "catalog path must be a string");
  assert.ok(relativePath.length > 0, "catalog path must not be empty");
  assert.ok(!/^(?:[a-z][a-z0-9+.-]*:|\/|\\\\)/i.test(relativePath),
    "catalog path must be project-relative: " + relativePath);
  assert.ok(!relativePath.includes("\\"), "catalog paths must use forward slashes: " + relativePath);
  assert.equal(path.posix.normalize(relativePath), relativePath,
    "catalog path must use normalized segments: " + relativePath);
  assert.ok(!relativePath.split("/").some((part) => part === "." || part === ".."),
    "catalog path must not contain traversal segments: " + relativePath);
  const target = path.resolve(root, relativePath);
  const relative = path.relative(root, target);
  assert.ok(relative && !relative.startsWith(".." + path.sep) && relative !== ".." &&
    !path.isAbsolute(relative), "catalog path must stay inside the project: " + relativePath);
  return target;
}

function assertSources(sources, label) {
  for (const source of sources ?? []) {
    assert.ok(typeof source.title === "string" && source.title.trim(), label + " source needs a title");
    assert.doesNotThrow(() => {
      assert.equal(typeof source.url, "string");
      const url = new URL(source.url);
      assert.ok(["http:", "https:"].includes(url.protocol));
      assert.ok(url.hostname);
    }, "invalid HTTP(S) source URL on " + label);
  }
}

test("catalog entries and generated topic routes are complete and safe", async () => {
  const catalog = JSON.parse(await readFile(projectFile("ATLAS_CATALOG.json"), "utf8"));
  assert.ok(Array.isArray(catalog.domains));
  assert.ok(Array.isArray(catalog.paths));
  assert.equal(catalog.domains.length, 15);

  const domainSlugs = new Set();
  const topicRoutes = new Set();
  const pathwayTitles = new Set();
  const readyPaths = new Set();
  let topicCount = 0;
  let readyCount = 0;
  let mappedCount = 0;

  for (const domain of catalog.domains) {
    assert.match(domain.slug, /^[a-z0-9-]+$/);
    assert.ok(!domainSlugs.has(domain.slug), "duplicate domain slug: " + domain.slug);
    domainSlugs.add(domain.slug);
    assert.ok(typeof domain.title === "string" && domain.title.trim(), domain.slug + " needs a title");
    assertSources(domain.sources, domain.slug);
    assert.ok(Array.isArray(domain.topics) && domain.topics.length > 0, domain.slug + " needs topics");
    const topicSlugs = new Set();
    for (const topic of domain.topics) {
      topicCount++;
      assert.match(topic.slug, /^[a-z0-9-]+$/);
      assert.ok(!topicSlugs.has(topic.slug), "duplicate topic slug: " + domain.slug + "/" + topic.slug);
      topicSlugs.add(topic.slug);
      assert.ok(["ready", "mapped"].includes(topic.status), "invalid status: " + topic.status);
      const topicPath = "topics/" + domain.slug + "/" + topic.slug + "/index.html";
      assert.ok(!topicRoutes.has(topicPath), "duplicate topic route: " + topicPath);
      assert.ok(existsSync(projectFile(topicPath)), "missing topic page: " + topicPath);
      topicRoutes.add(topicPath);

      if (topic.status === "ready") {
        readyCount++;
        assert.ok(typeof topic.coursePath === "string" && topic.coursePath,
          domain.slug + "/" + topic.slug + " needs coursePath");
        assert.ok(existsSync(projectFile(topic.coursePath)), "missing course: " + topic.coursePath);
        readyPaths.add(topic.coursePath);
      } else {
        mappedCount++;
      }
      assert.ok(typeof topic.title === "string" && topic.title.trim(),
        domain.slug + "/" + topic.slug + " needs a title");
      assertSources(topic.sources, domain.slug + "/" + topic.slug);
    }
  }

  assert.equal(topicCount, 216);
  assert.equal(readyCount, 15);
  assert.equal(mappedCount, 201);
  assert.ok(readyPaths.size > 0);
  for (const route of catalog.paths) {
    assert.ok(typeof route.title === "string" && route.title.trim(), "pathway needs a title");
    assert.ok(!pathwayTitles.has(route.title), "duplicate pathway title: " + route.title);
    pathwayTitles.add(route.title);
    assert.ok(Array.isArray(route.steps) && route.steps.length > 0, route.title + " needs route steps");
    assert.equal(new Set(route.steps).size, route.steps.length, route.title + " contains duplicate steps");
    for (const step of route.steps) {
      projectFile(step);
      assert.ok(topicRoutes.has(step) || existsSync(projectFile(step)), "missing route target: " + step);
    }
  }
});

test("catalog path validation rejects absolute, traversal, and non-normalized destinations", () => {
  for (const invalid of ["../outside.html", "topics/../../outside.html", "/outside.html", "topics\\docker\\index.html", "topics//docker/index.html"]) {
    assert.throws(() => projectFile(invalid), undefined, "unsafe route should fail: " + invalid);
  }
});

test("generated browser catalog matches the source catalog", async () => {
  const sourceCatalog = JSON.parse(await readFile(projectFile("ATLAS_CATALOG.json"), "utf8"));
  const generated = await readFile(projectFile("atlas-data.js"), "utf8");
  const prefix = "window.ATLAS=";
  const trimmed = generated.trimEnd();
  assert.ok(trimmed.startsWith(prefix), "generated atlas data must assign window.ATLAS");
  assert.ok(trimmed.endsWith(";"), "generated atlas data must end with a semicolon");
  const generatedCatalog = JSON.parse(trimmed.slice(prefix.length, -1));
  assert.deepEqual(generatedCatalog, sourceCatalog);
});
