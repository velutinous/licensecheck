---
name: licensecheck
description: Use when adding dependencies, preparing a release, or reviewing whether a project's dependency licenses are compatible with its own license (e.g. a GPL or AGPL package pulled into an MIT project). Audits installed licenses and flags redistribution risk.
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/licensecheck.mjs" *)
---

# licensecheck

Audit the licenses of a project's installed dependencies against the
project's **own** license, and surface anything that could constrain how the
project is distributed. A practical risk check, not legal advice.

## When to use this

- Before cutting a release or publishing a package.
- Right after adding or updating dependencies.
- When a reviewer asks "are we allowed to ship this?"
- Auditing an MIT/BSD/Apache project for copyleft (GPL/AGPL/LGPL) deps.

## How to run it

From the project root, with dependencies installed (`node_modules` present):

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/licensecheck.mjs"
```

Options:

- `--root DIR` — audit a project in another directory.
- `--allow NAME|SPDX` — accept a specific package or license id you've
  cleared (repeatable, or comma-separated). Use this to record an exception
  rather than silencing the whole check.
- `--json` — machine-readable output for CI.

The command exits `1` when any dependency is **flagged**, so it drops into a
CI step directly.

## How to read the result

Each dependency lands in one of three buckets:

- **flag** — a real redistribution concern for this project's license
  (e.g. a GPL dependency in a permissive project, an AGPL dependency in
  almost anything, or a proprietary/unlicensed package). Resolve these
  before shipping.
- **warn** — depends on how you use it (e.g. LGPL/MPL is usually fine when
  the library is used unmodified) or the license couldn't be determined.
- **ok** — compatible with the project's license.

## What to tell the user

Lead with the project's own license and the count of flagged deps. For each
flagged dependency, name it, its license, and *why* it's a concern in one
line — then suggest the realistic options: drop the dep, find a permissively
licensed alternative, change the project's own license, or `--allow` it with
a documented reason. Don't give a legal verdict; point to counsel for
anything load-bearing.
