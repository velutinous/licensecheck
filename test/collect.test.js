import { test } from "node:test";
import assert from "node:assert/strict";
import { collectDeps, licenseFromPkg } from "../lib/collect.js";

test("licenseFromPkg reads the modern string field", () => {
  assert.equal(licenseFromPkg({ license: "MIT" }), "MIT");
});

test("licenseFromPkg reads the old { type } object", () => {
  assert.equal(licenseFromPkg({ license: { type: "ISC" } }), "ISC");
});

test("licenseFromPkg reads the deprecated licenses array", () => {
  assert.equal(
    licenseFromPkg({ licenses: [{ type: "MIT" }, { type: "Apache-2.0" }] }),
    "MIT OR Apache-2.0",
  );
});

test("licenseFromPkg returns null when absent", () => {
  assert.equal(licenseFromPkg({}), null);
  assert.equal(licenseFromPkg(null), null);
});

test("collectDeps walks plain and scoped packages", () => {
  const tree = {
    "/p/node_modules": ["alpha", "@scope", ".bin"],
    "/p/node_modules/@scope": ["beta", "gamma"],
  };
  const files = {
    "/p/node_modules/alpha/package.json": { name: "alpha", version: "1.2.3", license: "MIT" },
    "/p/node_modules/@scope/beta/package.json": { name: "@scope/beta", version: "0.1.0", license: "GPL-3.0" },
    "/p/node_modules/@scope/gamma/package.json": { name: "@scope/gamma", version: "2.0.0", license: { type: "ISC" } },
  };
  const readdir = (p) => tree[p] || [];
  const readJson = (p) => files[p] || null;

  const deps = collectDeps("/p", { readdir, readJson });
  assert.equal(deps.length, 3);
  const byName = Object.fromEntries(deps.map((d) => [d.name, d]));
  assert.equal(byName["alpha"].license, "MIT");
  assert.equal(byName["@scope/beta"].license, "GPL-3.0");
  assert.equal(byName["@scope/gamma"].license, "ISC");
  assert.equal(byName["@scope/beta"].version, "0.1.0");
});

test("collectDeps skips dotfiles and missing node_modules", () => {
  assert.deepEqual(collectDeps("/none", { readdir: () => [], readJson: () => null }), []);
});

test("collectDeps dedupes by package name", () => {
  const tree = { "/p/node_modules": ["a", "b"] };
  const files = {
    "/p/node_modules/a/package.json": { name: "dup", version: "1.0.0", license: "MIT" },
    "/p/node_modules/b/package.json": { name: "dup", version: "2.0.0", license: "MIT" },
  };
  const deps = collectDeps("/p", { readdir: (p) => tree[p] || [], readJson: (p) => files[p] || null });
  assert.equal(deps.length, 1);
});
