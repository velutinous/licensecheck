import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateDep, checkDependencies } from "../lib/policy.js";

test("GPL dep flagged for a permissive project", () => {
  assert.equal(evaluateDep("permissive", "strong-copyleft").severity, "flag");
  assert.equal(evaluateDep("public-domain", "strong-copyleft").severity, "flag");
});

test("AGPL dep flagged for almost any project", () => {
  assert.equal(evaluateDep("permissive", "network-copyleft").severity, "flag");
  assert.equal(evaluateDep("weak-copyleft", "network-copyleft").severity, "flag");
  assert.equal(evaluateDep("strong-copyleft", "network-copyleft").severity, "flag");
});

test("LGPL/MPL dep warns for a permissive project", () => {
  assert.equal(evaluateDep("permissive", "weak-copyleft").severity, "warn");
});

test("permissive dep is ok anywhere", () => {
  assert.equal(evaluateDep("permissive", "permissive").severity, "ok");
  assert.equal(evaluateDep("strong-copyleft", "permissive").severity, "ok");
  assert.equal(evaluateDep("permissive", "public-domain").severity, "ok");
});

test("proprietary dep always flagged", () => {
  assert.equal(evaluateDep("proprietary", "proprietary").severity, "flag");
  assert.equal(evaluateDep("permissive", "proprietary").severity, "flag");
});

test("unknown dep warns", () => {
  assert.equal(evaluateDep("permissive", "unknown").severity, "warn");
});

test("GPL dep is ok inside a GPL project", () => {
  assert.equal(evaluateDep("strong-copyleft", "strong-copyleft").severity, "ok");
});

test("checkDependencies summarizes an MIT project", () => {
  const deps = [
    { name: "left-pad", version: "1.0.0", license: "MIT" },
    { name: "copyleft-thing", version: "2.0.0", license: "GPL-3.0" },
    { name: "weak-thing", version: "3.0.0", license: "LGPL-3.0" },
    { name: "mystery", version: "4.0.0", license: null },
  ];
  const { findings, summary } = checkDependencies(deps, { projectLicense: "MIT" });
  assert.equal(summary.total, 4);
  assert.equal(summary.flag, 1);
  assert.equal(summary.warn, 2); // LGPL warn + unknown warn
  assert.equal(summary.ok, 1);
  assert.equal(summary.shouldFail, true);
  assert.equal(summary.project.category, "permissive");

  const gpl = findings.find((f) => f.name === "copyleft-thing");
  assert.equal(gpl.severity, "flag");
  assert.equal(gpl.category, "strong-copyleft");
});

test("allow-list by name overrides a flag", () => {
  const deps = [{ name: "copyleft-thing", version: "2.0.0", license: "GPL-3.0" }];
  const { findings, summary } = checkDependencies(deps, {
    projectLicense: "MIT",
    allow: ["copyleft-thing"],
  });
  assert.equal(findings[0].severity, "ok");
  assert.equal(findings[0].reason, "allow-listed");
  assert.equal(summary.shouldFail, false);
});

test("allow-list by SPDX id overrides a flag", () => {
  const deps = [{ name: "copyleft-thing", version: "2.0.0", license: "GPL-3.0" }];
  const { summary } = checkDependencies(deps, {
    projectLicense: "MIT",
    allow: ["GPL-3.0"],
  });
  assert.equal(summary.shouldFail, false);
});

test("empty dependency set never fails", () => {
  const { summary } = checkDependencies([], { projectLicense: "MIT" });
  assert.equal(summary.total, 0);
  assert.equal(summary.shouldFail, false);
});
