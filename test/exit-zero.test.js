import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "scripts", "licensecheck.mjs");
const run = (args, cwd) => spawnSync(process.execPath, [CLI, ...args], { encoding: "utf8", cwd });

// An MIT project that depends on a GPL-3.0 package.
function gplInMitProject() {
  const dir = mkdtempSync(path.join(tmpdir(), "licensecheck-exit-"));
  writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: "app", license: "MIT" }));
  mkdirSync(path.join(dir, "node_modules", "copyleft-dep"), { recursive: true });
  writeFileSync(path.join(dir, "node_modules", "copyleft-dep", "package.json"), JSON.stringify({ name: "copyleft-dep", version: "1.0.0", license: "GPL-3.0" }));
  return dir;
}

test("a flagged license exits 1, for scripts and CI", () => {
  const r = run([], gplInMitProject());
  assert.equal(r.status, 1);
  assert.match(r.stdout, /copyleft-dep/);
});

test("--exit-zero reports the same dependency and exits 0, for the slash command", () => {
  const r = run(["--exit-zero"], gplInMitProject());
  assert.equal(r.status, 0);
  assert.match(r.stdout, /copyleft-dep/);
  assert.match(r.stdout, /GPL-3\.0/);
});
