#!/usr/bin/env node
// licensecheck — audit your installed dependencies' licenses for
// compatibility with your own project's license.
//
//   licensecheck [--root DIR] [--allow NAME|SPDX,...] [--json]
//
// Reads ./package.json for your project's license, walks ./node_modules,
// classifies every dependency, and flags licenses that could constrain how
// you distribute your project. Exit 1 if anything is flagged.
//
// This is a practical risk surface, not legal advice.

import { readFileSync, readdirSync } from "node:fs";
import { resolve, join } from "node:path";
import { checkDependencies } from "../lib/policy.js";
import { collectDeps } from "../lib/collect.js";

// --exit-zero: print the same report but always exit 0. The slash command
// passes it, because Claude Code throws away the output of a command that
// exits non-zero, and a report of problems is exactly what Claude should see.
const EXIT_ZERO = process.argv.includes("--exit-zero");
if (EXIT_ZERO) {
  process.argv = process.argv.filter((arg) => arg !== "--exit-zero");
  // Keep the whole report, error messages included, on stdout.
  process.stderr.write = process.stdout.write.bind(process.stdout);
}
const exit = (code) => process.exit(EXIT_ZERO ? 0 : code);

function parseArgs(argv) {
  const opts = { root: process.cwd(), allow: [], json: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--json") opts.json = true;
    else if (a === "-h" || a === "--help") opts.help = true;
    else if (a === "--root") opts.root = argv[++i];
    else if (a === "--allow") opts.allow.push(...String(argv[++i] || "").split(",").map((s) => s.trim()).filter(Boolean));
    else if (a.startsWith("--root=")) opts.root = a.slice(7);
    else if (a.startsWith("--allow=")) opts.allow.push(...a.slice(8).split(",").map((s) => s.trim()).filter(Boolean));
  }
  return opts;
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return null;
  }
}

function readdir(path) {
  try {
    return readdirSync(path, { withFileTypes: true })
      .filter((e) => e.isDirectory() || e.isSymbolicLink())
      .map((e) => e.name);
  } catch {
    return [];
  }
}

const HELP = `licensecheck — audit dependency licenses against your project's license

Usage:
  licensecheck [options]

Options:
  --root DIR          project root (default: current directory)
  --allow NAME|SPDX   accept a package by name or license id (repeatable, comma-ok)
  --json              machine-readable output
  --exit-zero         report flagged licenses but always exit 0
  -h, --help          show this help

Exit code 1 when any dependency is flagged.`;

const ICON = { flag: "✖", warn: "!", ok: "✓" };

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(HELP);
    return 0;
  }

  const root = resolve(opts.root);
  const projectPkg = readJson(join(root, "package.json"));
  if (!projectPkg) {
    console.error(`licensecheck: no package.json found in ${root}`);
    return 1;
  }
  const projectLicense =
    (typeof projectPkg.license === "string" && projectPkg.license) ||
    (projectPkg.license && projectPkg.license.type) ||
    null;

  const deps = collectDeps(root, { readdir, readJson });
  const { findings, summary } = checkDependencies(deps, {
    projectLicense,
    allow: opts.allow,
  });

  if (opts.json) {
    console.log(JSON.stringify({ summary, findings }, null, 2));
    return summary.shouldFail ? 1 : 0;
  }

  const name = projectPkg.name || "(project)";
  console.log(`licensecheck — ${name}`);
  console.log(
    `project license: ${summary.project.license || "none declared"} (${summary.project.category})`,
  );
  console.log("");

  if (deps.length === 0) {
    console.log("No dependencies found in node_modules.");
    return 0;
  }

  const show = (sev) =>
    findings
      .filter((f) => f.severity === sev)
      .sort((a, b) => a.name.localeCompare(b.name));

  const flagged = show("flag");
  const warned = show("warn");

  if (flagged.length) {
    console.log("FLAGGED:");
    for (const f of flagged) {
      console.log(`  ${ICON.flag} ${f.name}@${f.version || "?"}  ${f.license || "unknown"}`);
      console.log(`      ${f.reason}`);
    }
    console.log("");
  }
  if (warned.length) {
    console.log("WARN:");
    for (const f of warned) {
      console.log(`  ${ICON.warn} ${f.name}@${f.version || "?"}  ${f.license || "unknown"}`);
      console.log(`      ${f.reason}`);
    }
    console.log("");
  }

  console.log(
    `${summary.total} dependencies — ${summary.flag} flagged, ${summary.warn} warn, ${summary.ok} ok`,
  );
  if (summary.shouldFail) {
    console.log("Review the flagged licenses before you distribute this project.");
  } else if (summary.warn) {
    console.log("No blocking issues. Review the warnings if you redistribute.");
  } else {
    console.log("All dependency licenses look compatible.");
  }
  return summary.shouldFail ? 1 : 0;
}

exit(main());
