import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import test from "node:test";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));

async function collectJavaScript(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === ".git" || entry.name === "node_modules") return [];
      return collectJavaScript(fullPath);
    }
    return entry.isFile() && entry.name.endsWith(".js") ? [fullPath] : [];
  }));
  return nested.flat();
}

test("all project JavaScript files parse", async (t) => {
  const files = (await collectJavaScript(projectRoot)).sort();
  assert.ok(files.length > 0, "expected to find JavaScript source files");

  await Promise.all(files.map((file) => t.test(path.relative(projectRoot, file), async () => {
    const source = await readFile(file, "utf8");
    assert.doesNotThrow(() => new vm.Script(source, { filename: file }));
  })));
});
