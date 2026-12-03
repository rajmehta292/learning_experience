import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = fileURLToPath(new URL("../", import.meta.url));
const generator = path.join(root, "BUILD-ATLAS.ps1");

test("atlas generator check mode verifies current output without a write pass", (t) => {
  const commands = process.platform === "win32" ? ["pwsh", "powershell.exe"] : ["pwsh"];
  let result;
  for (const command of commands) {
    result = spawnSync(command, ["-NoProfile", "-File", generator, "-Check"], {
      cwd: root,
      encoding: "utf8",
      timeout: 30000,
    });
    if (result.error?.code !== "ENOENT") break;
  }
  if (!result || result.error?.code === "ENOENT") {
    t.skip("PowerShell is unavailable; run BUILD-ATLAS.ps1 -Check on the project host");
    return;
  }
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /All generated atlas outputs are current \(216 topic folders checked\)\./);
});
