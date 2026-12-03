import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = fileURLToPath(new URL("../", import.meta.url));

async function collectDocuments(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const groups = await Promise.all(entries.map(async (entry) => {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === ".git" || entry.name === "node_modules") return [];
      return collectDocuments(file);
    }
    return entry.isFile() && /\.(?:html|md)$/i.test(entry.name) ? [file] : [];
  }));
  return groups.flat();
}

function resolveLocalTarget(source, destination) {
  let value = destination.trim();
  if (!value || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(value)) return null;
  if (value.startsWith("<") && value.endsWith(">")) value = value.slice(1, -1);
  value = value.split(/[?#]/, 1)[0];
  if (!value) return null;
  let decoded;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    return { error: "invalid percent encoding" };
  }
  const target = path.resolve(path.dirname(source), decoded);
  const relative = path.relative(root, target);
  if (relative === ".." || relative.startsWith(".." + path.sep) || path.isAbsolute(relative)) {
    return { error: "path escapes project root" };
  }
  if (!existsSync(target)) return { error: "target does not exist" };
  return { target };
}

function destinationsFromHtml(content) {
  return [...content.matchAll(/\b(?:href|src)\s*=\s*(["'])(.*?)\1/gi)]
    .map((match) => match[2]);
}

function destinationsFromMarkdown(content) {
  return [...content.matchAll(/\]\(([^)]+)\)/g)].map((match) => {
    const value = match[1].trim();
    if (value.startsWith("<")) {
      const end = value.indexOf(">");
      return end >= 0 ? value.slice(0, end + 1) : value;
    }
    return value.split(/\s+/, 1)[0];
  });
}

test("all local HTML and Markdown destinations resolve inside the project", async () => {
  const files = await collectDocuments(root);
  const broken = [];
  let checked = 0;
  for (const file of files) {
    const content = await readFile(file, "utf8");
    const destinations = file.endsWith(".html")
      ? destinationsFromHtml(content)
      : destinationsFromMarkdown(content);
    for (const destination of destinations) {
      const result = resolveLocalTarget(file, destination);
      if (!result) continue;
      checked++;
      if (result.error) {
        broken.push(path.relative(root, file) + " → " + destination + " (" + result.error + ")");
      }
    }
  }
  assert.ok(files.length >= 400, "expected to scan the authored and generated document tree");
  assert.ok(checked >= 1000, "expected to verify a broad set of local destinations");
  assert.deepEqual(broken, []);
});
