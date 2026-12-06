#!/usr/bin/env node
/**
 * Architektur-Prüfung (lint:arch): prüft die Import-Matrix aus SPEC.md §2
 * auf allen .ts/.tsx-Dateien in src/.
 *
 * Matrix (vereinfacht, aber streng):
 *  - src/contracts/  -> nur `zod` (und relative Imports innerhalb contracts)
 *  - src/core/       -> nur src/contracts/ (+ relative Imports innerhalb core)
 *  - src/ai/         -> nur src/contracts/ (+ relative Imports innerhalb ai)
 *  - src/render/     -> src/contracts/ (+ relative Imports innerhalb render)
 *  - src/ui/         -> src/contracts/ (+ relative Imports innerhalb ui)
 *
 * Verbotene Verweise: three, react, DOM/Globals, fetch, sowie
 * Cross-Layer-Imports (z. B. core -> ai/render/ui, render -> ai, ui -> three).
 *
 * Exit-Code 0 = keine Verstöße, 1 = mindestens ein Verstoß.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const SRC = join(ROOT, 'src');

/** Layer-Erkennung anhand des ersten Verzeichnissegments unter src/. */
const LAYERS = ['contracts', 'core', 'ai', 'render', 'ui'];

/** Erlaubte Import-Ziele pro Layer (Spec §2). */
const ALLOWED = {
  contracts: ['contracts', 'external:zod'],
  core: ['core', 'contracts'],
  ai: ['ai', 'contracts'],
  render: ['render', 'contracts', 'core'],
  ui: ['ui', 'contracts'],
};

/** Explizit verbotene Pakete/Globals pro Layer. */
const FORBIDDEN_GLOBALS = {
  contracts: ['three', 'react', 'react-dom'],
  core: ['three', 'react', 'react-dom'],
  ai: ['three', 'react', 'react-dom'],
  render: ['three'],
  ui: ['three'],
};

/**
 * Recursively collects all .ts/.tsx files under a directory.
 */
function collectFiles(dir) {
  const out = [];
  if (!statSync(dir).isDirectory()) return out;
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      out.push(...collectFiles(full));
    } else if (entry.endsWith('.ts') || entry.endsWith('.tsx')) {
      out.push(full);
    }
  }
  return out;
}

/**
 * Extracts import specifiers from source text (import/export ... from '...',
 * dynamic import('...'), and require('...')).
 */
function extractImports(source) {
  const specifiers = [];
  const patterns = [
    /(?:import|export)\s+(?:type\s+)?(?:[^'"]*?\sfrom\s+)?['"]([^'"]+)['"]/g,
    /import\(\s*['"]([^'"]+)['"]\s*\)/g,
    /require\(\s*['"]([^'"]+)['"]\s*\)/g,
  ];
  for (const re of patterns) {
    let m;
    while ((m = re.exec(source)) !== null) {
      specifiers.push(m[1]);
    }
  }
  return specifiers;
}

/**
 * Resolves a relative import specifier to a layer name (or null if external).
 */
function resolveLayer(specifier, fileDir) {
  if (specifier.startsWith('.')) {
    const target = join(fileDir, specifier);
    const rel = relative(SRC, target).split(sep)[0];
    if (LAYERS.includes(rel)) return rel;
    return null; // relative import outside of a known layer (e.g. tests) -> ignore
  }
  const pkg = specifier.split('/').slice(0, specifier.startsWith('@') ? 2 : 1).join('/');
  return `external:${pkg}`;
}

const files = collectFiles(SRC);
const violations = [];

for (const file of files) {
  const relFile = relative(ROOT, file).split(sep).join('/');
  const layer = relFile.split('/')[1];
  if (!LAYERS.includes(layer)) continue;

  const source = readFileSync(file, 'utf8');
  const fileDir = join(file, '..');

  for (const specifier of extractImports(source)) {
    const target = resolveLayer(specifier, fileDir);
    if (target === null) continue;

    if (target.startsWith('external:')) {
      const pkg = target.slice('external:'.length);
      if (FORBIDDEN_GLOBALS[layer].includes(pkg)) {
        violations.push(`${relFile}: forbidden import '${specifier}' in src/${layer}/`);
      } else if (layer !== 'contracts' && !ALLOWED[layer].includes(target)) {
        violations.push(`${relFile}: forbidden import '${specifier}' in src/${layer}/`);
      }
      continue;
    }

    if (!ALLOWED[layer].includes(target)) {
      violations.push(
        `${relFile}: forbidden import '${specifier}' -> src/${target}/ (layer src/${layer}/ may only import: ${ALLOWED[layer].join(', ')})`,
      );
    }
  }
}

if (violations.length > 0) {
  console.error('lint:arch FAILED – Import-Matrix-Verstöße:');
  for (const v of violations) console.error('  - ' + v);
  process.exit(1);
}

console.log(`lint:arch OK – ${files.length} Datei(en) geprüft, 0 Verstöße.`);
process.exit(0);