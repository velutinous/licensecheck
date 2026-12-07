# licensecheck

Audit your dependencies' licenses for compatibility with your **own**
project's license, and flag anything that could constrain how you distribute
it — a GPL package pulled into an MIT project, an AGPL dependency in a web
service, a proprietary or unlicensed package you can't legally redistribute.

A practical risk surface. **Not legal advice** — for anything load-bearing,
talk to counsel.

- Zero dependencies. Node ≥ 20.
- Works as a CLI, a Claude Code plugin (skill + `/licensecheck:licensecheck` command), and
  a GitHub Action step (exits non-zero on a flagged license).
- Reads the real `license` field from every installed package — the modern
  string form, the old `{ type }` object, and the deprecated `licenses[]`
  array — including scoped `@scope/pkg` packages.

## Use it as a CLI

From your project root, with dependencies installed:

```bash
npx -y github:velutinous/licensecheck
```

Or clone and run directly:

```bash
node scripts/licensecheck.mjs
```

```
licensecheck — myapp
project license: MIT (permissive)

FLAGGED:
  ✖ some-gpl-lib@2.0.0  GPL-3.0
      GPL dependency — linking it can require your combined work to be GPL

WARN:
  ! some-lgpl-lib@1.0.0  LGPL-3.0
      LGPL/MPL dependency — obligations apply if you modify the library; usually fine when used unmodified

42 dependencies — 1 flagged, 1 warn, 40 ok
Review the flagged licenses before you distribute this project.
```

### Options

| Flag | Meaning |
|------|---------|
| `--root DIR` | Audit a project in another directory (default: cwd). |
| `--allow NAME\|SPDX` | Accept a package by name or license id (repeatable, comma-ok). |
| `--json` | Machine-readable output for CI. |
| `-h, --help` | Show help. |

The command exits `1` when any dependency is flagged.

## How it decides

Every dependency's license is classified into a category:

| Category | Examples |
|----------|----------|
| public-domain | Unlicense, CC0, 0BSD |
| permissive | MIT, ISC, BSD, Apache-2.0 |
| weak-copyleft | LGPL, MPL, EPL, CDDL |
| strong-copyleft | GPL |
| network-copyleft | AGPL, SSPL |
| proprietary | UNLICENSED, "SEE LICENSE IN …" |
| unknown | missing or unrecognized |

Then each dependency is judged against **your** project's own category:

- **flag** — a real redistribution concern (GPL in a permissive project,
  AGPL almost anywhere, or a proprietary/unlicensed package).
- **warn** — depends on how you use it (LGPL/MPL is usually fine unmodified),
  or the license couldn't be determined.
- **ok** — compatible with your project's license.

A GPL dependency is fine inside a GPL project; it's only flagged when it would
constrain a more permissively-licensed project.

## Use it in GitHub Actions

```yaml
- uses: actions/setup-node@v4
  with:
    node-version: 22
- run: npm ci
- run: npx -y github:velutinous/licensecheck
```

The step fails the build on any flagged license. Record a reviewed exception
with `--allow`:

```yaml
- run: npx -y github:velutinous/licensecheck --allow some-gpl-lib
```

## Use it in Claude Code

```
/plugin marketplace add velutinous/claude-plugins
/plugin install licensecheck@velutinous
```

The first line adds [one marketplace](https://github.com/velutinous/claude-plugins) that holds all of my Claude Code plugins; you only need it once.

Then run `/licensecheck:licensecheck` in any project (typing `/licensecheck` finds
it in the menu), or let the `licensecheck` skill kick in when you add
dependencies or prepare a release.

## As a library

The package is not on npm; install it from GitHub:

```bash
npm install github:velutinous/licensecheck
```

```js
import { classifyLicense, checkDependencies } from "@velutinous/licensecheck";

classifyLicense("AGPL-3.0"); // { id: "AGPL-3.0", category: "network-copyleft", osiApproved: true }

checkDependencies(
  [{ name: "foo", version: "1.0.0", license: "GPL-3.0" }],
  { projectLicense: "MIT" },
);
// { findings: [...], summary: { flag: 1, shouldFail: true, ... } }
```

## License

MIT
