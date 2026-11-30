#!/usr/bin/env node
// Asserts that every given dot-path i18n key exists and is non-empty in all locales.
// Usage: node scripts/check-i18n-keys.mjs devices.status.device devices.status.offline
import { readFileSync, readdirSync } from "node:fs";

const localesDir = new URL("../src/i18n/locales/", import.meta.url);
const keys = process.argv.slice(2);

if (keys.length === 0) {
  console.error("Usage: node scripts/check-i18n-keys.mjs <dot.path.key> [...]");
  process.exit(2);
}

const localeFiles = readdirSync(localesDir)
  .filter((file) => file.endsWith(".json"))
  .sort();

if (localeFiles.length === 0) {
  console.error(`No locale files found in ${localesDir.pathname}`);
  process.exit(1);
}

function resolveKey(tree, key) {
  let node = tree;
  for (const part of key.split(".")) {
    if (node === null || typeof node !== "object" || !(part in node)) {
      return undefined;
    }
    node = node[part];
  }
  return node;
}

let missing = 0;
for (const file of localeFiles) {
  const locale = file.replace(/\.json$/, "");
  const tree = JSON.parse(readFileSync(new URL(file, localesDir), "utf8"));
  for (const key of keys) {
    const value = resolveKey(tree, key);
    if (typeof value !== "string" || value.trim() === "") {
      console.log(`${locale} ${key}`);
      missing++;
    }
  }
}

if (missing > 0) {
  console.error(`Missing or empty i18n keys: ${missing}`);
  process.exit(1);
}

console.log(`OK: ${keys.length} key(s) present in ${localeFiles.length} locale(s)`);
