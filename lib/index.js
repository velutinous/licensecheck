// Public API for licensecheck's pure core.
export { classifyLicense, normalizeSpdx, CATEGORIES } from "./licenses.js";
export { evaluateDep, checkDependencies } from "./policy.js";
