/**
 * Shared read-only helpers for the Phase 04 F02 acceptance tests.
 *
 * Written from the feature card before reading the F02 implementation.
 * Deterministic: fixed paths, local files only, no network, no clock, no
 * randomness.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const REPO_ROOT = resolve(import.meta.dirname, '..', '..', '..');
export const PLANNER_DIR = join(REPO_ROOT, 'packages', 'planner');
export const PLANNER_SRC = join(PLANNER_DIR, 'src');

export function readText(filePath: string): string {
  return readFileSync(filePath, 'utf8');
}

/** Recursively list files under `dir` as sorted POSIX-style relative paths. */
export function listFiles(dir: string, prefix = ''): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const relativePath = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
      return entry.isDirectory() ? listFiles(join(dir, entry.name), relativePath) : [relativePath];
    })
    .sort();
}

/**
 * Strip block and line comments so a scan is about code, not prose. Naive on
 * purpose: the scanned modules are tiny, pure TS with no URL literals.
 */
export function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|\s)\/\/[^\n]*/g, '$1 ');
}

/** All static/dynamic import, require and re-export specifiers in a source. */
export function importSpecifiers(source: string): string[] {
  const code = stripComments(source);
  const specifiers: string[] = [];
  for (const match of code.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)) {
    specifiers.push(match[1]);
  }
  for (const match of code.matchAll(/\bimport\s+['"]([^'"]+)['"]/g)) {
    specifiers.push(match[1]);
  }
  for (const match of code.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g)) {
    specifiers.push(match[1]);
  }
  for (const match of code.matchAll(/\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g)) {
    specifiers.push(match[1]);
  }
  return specifiers;
}

interface ScanRule {
  label: string;
  pattern: RegExp;
}

/**
 * AC-F02-6 purity rules for the two F02 modules. Kept as an exported table so
 * the bite-control tests can prove every rule fires on a planted source.
 */
export const PURITY_RULES: readonly ScanRule[] = [
  { label: 'eval', pattern: /\beval\s*\(/ },
  { label: 'new Function', pattern: /\bnew\s+Function\b|\bFunction\s*\(/ },
  { label: 'dynamic RegExp', pattern: /\bnew\s+RegExp\s*\(|\bRegExp\s*\(/ },
  {
    label: 'clock',
    pattern:
      /\bDate\s*\.\s*now\b|\bnew\s+Date\b|\bperformance\s*\.\s*now\b|\bsetTimeout\s*\(|\bsetInterval\s*\(/,
  },
  { label: 'randomness', pattern: /\bMath\s*\.\s*random\b|\bcrypto\b|\bgetRandomValues\b/ },
  { label: 'console', pattern: /\bconsole\s*\./ },
  {
    label: 'io',
    pattern: /\bfetch\s*\(|\bXMLHttpRequest\b|\bprocess\s*\.|\brequire\s*\(|\bglobalThis\b/,
  },
  { label: 'node builtin', pattern: /['"]node:/ },
];

/** Labels of every purity rule the given source violates. */
export function purityViolations(source: string): string[] {
  const code = stripComments(source);
  return PURITY_RULES.filter((rule) => rule.pattern.test(code)).map((rule) => rule.label);
}
