// Decide whether a dependency's license is a concern for THIS project's license.
// Pure. This is a practical heuristic to surface risk — not legal advice.
//
//   evaluateDep(projectCategory, depCategory) -> { severity, reason }
//   checkDependencies(deps, { projectLicense, allow }) -> { findings, summary }
//
// severity: "ok" | "warn" | "flag"

import { classifyLicense } from "./licenses.js";

// How much copyleft the project itself already accepts, high = more permissive distribution.
const PERMISSIVENESS = {
  "public-domain": 5,
  permissive: 4,
  proprietary: 4, // a closed/commercial product distributes like a permissive one would
  "weak-copyleft": 3,
  "strong-copyleft": 2,
  "network-copyleft": 1,
  unknown: 4,
};

const DEP_RISK = {
  "public-domain": 0,
  permissive: 0,
  "weak-copyleft": 2,
  "strong-copyleft": 3,
  "network-copyleft": 4,
  proprietary: 5,
  unknown: 2,
};

export function evaluateDep(projectCategory, depCategory) {
  if (depCategory === "proprietary") {
    return { severity: "flag", reason: "proprietary/unlicensed dependency — you need an explicit license grant to redistribute it" };
  }
  if (depCategory === "unknown") {
    return { severity: "warn", reason: "license could not be determined — verify it manually" };
  }
  const projectAllows = PERMISSIVENESS[projectCategory] ?? 4;
  const risk = DEP_RISK[depCategory] ?? 2;

  // The more permissive your project, the more a copyleft dependency can constrain it.
  if (depCategory === "network-copyleft" && projectAllows >= 2) {
    return { severity: "flag", reason: "AGPL dependency — network use can trigger source-disclosure obligations on your whole service" };
  }
  if (depCategory === "strong-copyleft" && projectAllows >= 3) {
    return { severity: "flag", reason: "GPL dependency — linking it can require your combined work to be GPL" };
  }
  if (depCategory === "weak-copyleft" && projectAllows >= 4) {
    return { severity: "warn", reason: "LGPL/MPL dependency — obligations apply if you modify the library; usually fine when used unmodified" };
  }
  // Project is itself at least as copyleft as the dependency: compatible.
  if (risk <= (5 - projectAllows) + 1) return { severity: "ok", reason: "compatible with your project's license" };
  return { severity: "ok", reason: "compatible" };
}

export function checkDependencies(deps, { projectLicense, allow = [] } = {}) {
  const projectCategory = classifyLicense(projectLicense).category;
  const allowNames = new Set(allow.map((a) => String(a)));
  const allowIds = new Set(allow.map((a) => String(a).toUpperCase()));
  const findings = [];

  for (const dep of deps) {
    const cls = classifyLicense(dep.license);
    let { severity, reason } = evaluateDep(projectCategory, cls.category);
    if (allowNames.has(dep.name) || (cls.id && allowIds.has(cls.id))) {
      severity = "ok";
      reason = "allow-listed";
    }
    findings.push({
      name: dep.name,
      version: dep.version || null,
      license: cls.id || dep.license || null,
      category: cls.category,
      severity,
      reason,
    });
  }

  const summary = {
    project: { license: classifyLicense(projectLicense).id, category: projectCategory },
    total: findings.length,
    flag: findings.filter((f) => f.severity === "flag").length,
    warn: findings.filter((f) => f.severity === "warn").length,
    ok: findings.filter((f) => f.severity === "ok").length,
    shouldFail: findings.some((f) => f.severity === "flag"),
  };
  return { findings, summary };
}
