---
description: Audit dependency licenses for compatibility with this project's license
allowed-tools: Bash(node "${CLAUDE_PLUGIN_ROOT}/scripts/licensecheck.mjs" *)
---

Audit this project's dependency licenses and report compatibility risk.

Run the checker from the project root:

!`node "${CLAUDE_PLUGIN_ROOT}/scripts/licensecheck.mjs" --exit-zero $ARGUMENTS`

Then, based on the output above:

- Lead with the project's own license and how many dependencies are flagged.
- For each **flagged** dependency, name it, its license, and the one-line
  reason it's a concern (copyleft reaching your distribution, AGPL network
  obligations, or a proprietary/unlicensed package).
- Suggest realistic fixes: drop it, swap for a permissively licensed
  alternative, change the project's own license, or record an exception with
  `--allow <name>` and a documented reason.

This is a practical risk surface, not legal advice — point to counsel for
anything load-bearing.
