import { test } from "node:test";
import assert from "node:assert/strict";
import { classifyLicense, normalizeSpdx, CATEGORIES } from "../lib/licenses.js";

test("permissive licenses", () => {
  for (const id of ["MIT", "ISC", "Apache-2.0", "BSD-3-Clause", "BSD-2-Clause", "0BSD"]) {
    const c = classifyLicense(id).category;
    assert.ok(
      c === "permissive" || c === "public-domain",
      `${id} -> ${c}`,
    );
  }
});

test("GPL is strong copyleft", () => {
  assert.equal(classifyLicense("GPL-3.0").category, "strong-copyleft");
  assert.equal(classifyLicense("GPL-2.0-only").category, "strong-copyleft");
  assert.equal(classifyLicense("GPL-3.0-or-later").category, "strong-copyleft");
});

test("AGPL is network copyleft", () => {
  assert.equal(classifyLicense("AGPL-3.0").category, "network-copyleft");
  assert.equal(classifyLicense("AGPL-3.0-only").category, "network-copyleft");
});

test("LGPL and MPL are weak copyleft", () => {
  assert.equal(classifyLicense("LGPL-3.0").category, "weak-copyleft");
  assert.equal(classifyLicense("LGPL-2.1-or-later").category, "weak-copyleft");
  assert.equal(classifyLicense("MPL-2.0").category, "weak-copyleft");
});

test("public domain dedications", () => {
  assert.equal(classifyLicense("Unlicense").category, "public-domain");
  assert.equal(classifyLicense("CC0-1.0").category, "public-domain");
});

test("proprietary / unlicensed", () => {
  assert.equal(classifyLicense("UNLICENSED").category, "proprietary");
  assert.equal(classifyLicense("SEE LICENSE IN LICENSE.txt").category, "proprietary");
});

test("unknown and empty", () => {
  assert.equal(classifyLicense("").category, "unknown");
  assert.equal(classifyLicense(null).category, "unknown");
  assert.equal(classifyLicense("Totally-Made-Up-1.0").category, "unknown");
});

test("normalizeSpdx aliases and casing", () => {
  assert.equal(normalizeSpdx("apache2"), "APACHE-2.0");
  assert.equal(normalizeSpdx("The MIT License"), "MIT");
  assert.equal(normalizeSpdx("gplv3"), "GPL-3.0");
  assert.equal(normalizeSpdx("  mit  "), "MIT");
});

test("SPDX OR expression takes the first term", () => {
  assert.equal(classifyLicense("(MIT OR Apache-2.0)").category, "permissive");
  // first term GPL wins
  assert.equal(classifyLicense("GPL-3.0 OR MIT").category, "strong-copyleft");
});

test("OSI approval flag", () => {
  assert.equal(classifyLicense("MIT").osiApproved, true);
  assert.equal(classifyLicense("CC0-1.0").osiApproved, false);
});

test("CATEGORIES includes unknown", () => {
  assert.ok(CATEGORIES.includes("unknown"));
  assert.ok(CATEGORIES.includes("permissive"));
  assert.ok(CATEGORIES.includes("network-copyleft"));
});
