// Collect installed dependencies and their declared licenses from a
// node_modules tree. Pure given injected fs-like readers, so it's testable.
//
//   collectDeps(root, { readdir, readJson }) -> [{ name, version, license }]
//
// readdir(path)  -> string[] of entry names (dirs), or [] if absent
// readJson(path) -> parsed object, or null if absent/unreadable

// Pull a license string out of a package.json object, covering the
// modern `license` field, the deprecated `licenses` array, and the very
// old `{ type }` object form.
export function licenseFromPkg(pkg) {
  if (!pkg || typeof pkg !== "object") return null;
  const l = pkg.license;
  if (typeof l === "string" && l.trim()) return l.trim();
  if (l && typeof l === "object" && typeof l.type === "string") return l.type.trim();
  const arr = pkg.licenses;
  if (Array.isArray(arr) && arr.length) {
    const types = arr
      .map((e) => (typeof e === "string" ? e : e && e.type))
      .filter(Boolean);
    if (types.length) return types.join(" OR ");
  }
  return null;
}

export function collectDeps(root, { readdir, readJson }) {
  const nm = join(root, "node_modules");
  const entries = readdir(nm) || [];
  const deps = [];
  const seen = new Set();

  const addPkg = (dir, fallbackName) => {
    const pkg = readJson(join(dir, "package.json"));
    const name = (pkg && pkg.name) || fallbackName;
    if (!name || seen.has(name)) return;
    seen.add(name);
    deps.push({
      name,
      version: (pkg && pkg.version) || null,
      license: licenseFromPkg(pkg),
    });
  };

  for (const entry of entries) {
    if (entry.startsWith(".")) continue;
    if (entry.startsWith("@")) {
      // Scoped packages: node_modules/@scope/<pkg>
      const scopeDir = join(nm, entry);
      for (const sub of readdir(scopeDir) || []) {
        if (sub.startsWith(".")) continue;
        addPkg(join(scopeDir, sub), `${entry}/${sub}`);
      }
    } else {
      addPkg(join(nm, entry), entry);
    }
  }

  deps.sort((a, b) => a.name.localeCompare(b.name));
  return deps;
}

// Minimal path join that doesn't depend on node:path, so lib stays portable.
function join(...parts) {
  return parts.join("/").replace(/\/+/g, "/");
}
