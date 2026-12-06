// Classify SPDX license identifiers into categories. Pure.
//
//   classifyLicense(spdx) -> { id, category, osiApproved }
//
// Categories:
//   public-domain    Unlicense, CC0, 0BSD, WTFPL
//   permissive       MIT, BSD, Apache-2.0, ISC — use freely
//   weak-copyleft    LGPL, MPL, EPL — file/library-level copyleft
//   strong-copyleft  GPL — derivative works must be GPL
//   network-copyleft AGPL — copyleft triggered by network use
//   proprietary      UNLICENSED, commercial, "SEE LICENSE"
//   unknown          missing or unrecognized

const CATEGORY = {
  "public-domain": ["UNLICENSE", "CC0-1.0", "0BSD", "WTFPL", "PUBLIC-DOMAIN", "CC-PDDC"],
  permissive: [
    "MIT", "MIT-0", "ISC", "APACHE-2.0", "APACHE-1.1", "BSD-2-CLAUSE", "BSD-3-CLAUSE",
    "BSD", "BSD-3-CLAUSE-CLEAR", "BSL-1.0", "ZLIB", "X11", "PYTHON-2.0", "PSF-2.0",
    "CC-BY-4.0", "CC-BY-3.0", "UPL-1.0", "BLUEOAK-1.0.0", "MS-PL",
  ],
  "weak-copyleft": [
    "LGPL-2.0-ONLY", "LGPL-2.0-OR-LATER", "LGPL-2.1-ONLY", "LGPL-2.1-OR-LATER",
    "LGPL-3.0-ONLY", "LGPL-3.0-OR-LATER", "LGPL-2.1", "LGPL-3.0",
    "MPL-1.1", "MPL-2.0", "EPL-1.0", "EPL-2.0", "CDDL-1.0", "CDDL-1.1", "CC-BY-SA-4.0", "OSL-3.0",
  ],
  "strong-copyleft": [
    "GPL-2.0-ONLY", "GPL-2.0-OR-LATER", "GPL-3.0-ONLY", "GPL-3.0-OR-LATER",
    "GPL-2.0", "GPL-3.0", "GPL", "COPYLEFT",
  ],
  "network-copyleft": [
    "AGPL-3.0-ONLY", "AGPL-3.0-OR-LATER", "AGPL-3.0", "AGPL", "EUPL-1.2", "SSPL-1.0",
  ],
  proprietary: ["UNLICENSED", "SEE LICENSE IN", "COMMERCIAL", "PROPRIETARY", "NONE"],
};

const OSI_APPROVED = new Set([
  "MIT", "ISC", "APACHE-2.0", "BSD-2-CLAUSE", "BSD-3-CLAUSE", "LGPL-2.1", "LGPL-3.0",
  "GPL-2.0", "GPL-3.0", "AGPL-3.0", "MPL-2.0", "EPL-2.0", "BSL-1.0", "ZLIB", "OSL-3.0",
]);

const LOOKUP = new Map();
for (const [category, ids] of Object.entries(CATEGORY)) {
  for (const id of ids) LOOKUP.set(id, category);
}

// Normalize common spellings to an SPDX-ish key.
export function normalizeSpdx(raw) {
  if (!raw || typeof raw !== "string") return null;
  let s = raw.trim().toUpperCase();
  // Strip a surrounding SPDX expression's parens and take the first term of OR/AND.
  s = s.replace(/^\(|\)$/g, "");
  s = s.split(/\s+(?:OR|AND)\s+/)[0].trim();
  s = s.replace(/\s+/g, "-");
  // Common aliases.
  const alias = {
    "APACHE2": "APACHE-2.0", "APACHE-2": "APACHE-2.0", "APACHE": "APACHE-2.0",
    "BSD-2": "BSD-2-CLAUSE", "BSD-3": "BSD-3-CLAUSE", "NEW-BSD": "BSD-3-CLAUSE",
    "THE-MIT-LICENSE": "MIT", "MIT-LICENSE": "MIT",
    "GPLV2": "GPL-2.0", "GPLV3": "GPL-3.0", "AGPLV3": "AGPL-3.0", "LGPLV3": "LGPL-3.0",
    "WTFPL-2.0": "WTFPL",
  };
  return alias[s] || s;
}

export function classifyLicense(raw) {
  const id = normalizeSpdx(raw);
  if (!id) return { id: null, category: "unknown", osiApproved: false };
  let category = LOOKUP.get(id);
  if (!category) {
    // Prefix fallbacks for versioned ids we didn't enumerate.
    if (/^AGPL/.test(id)) category = "network-copyleft";
    else if (/^LGPL/.test(id)) category = "weak-copyleft";
    else if (/^GPL/.test(id)) category = "strong-copyleft";
    else if (/^(MPL|EPL|CDDL|OSL)/.test(id)) category = "weak-copyleft";
    else if (/^(BSD|MIT|ISC|APACHE|ZLIB)/.test(id)) category = "permissive";
    else if (id.includes("SEE-LICENSE") || id === "UNLICENSED") category = "proprietary";
    else category = "unknown";
  }
  return { id, category, osiApproved: OSI_APPROVED.has(id) };
}

export const CATEGORIES = Object.keys(CATEGORY).concat("unknown");
