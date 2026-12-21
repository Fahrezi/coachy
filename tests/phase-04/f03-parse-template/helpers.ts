/**
 * Shared fixtures and helpers for the Phase 04 F03 acceptance suite
 * (`parseTemplate`).
 *
 * Written from the feature card (`docs/reports/phase-04/features/F03-parse-template.md`)
 * and the build-plan §4.1 example, **before** reading
 * `packages/planner/src/parse-template.ts`. Deterministic: local files only,
 * fixed data, no network, no clock, no randomness.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import ts from 'typescript';

import {
  TemplateValidationError,
  type TemplateHeader,
  type TemplateIssue,
} from '../../../packages/planner/src/parse-template';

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
 * The build-plan §4.1 example template, verbatim. Every test starts from a
 * JSON round-trip of this text so no test can mutate another test's fixture.
 */
export const EXAMPLE_JSON = `{
  "schemaVersion": 1,
  "id": "marathon-2day-v1",
  "name": "Marathon, 2 runs per week",
  "author": "owner",
  "target": { "distance_m": 42195 },
  "runsPerWeek": 2,
  "weeks": { "min": 20, "ideal": 30, "max": 40 },
  "constraints": {
    "maxWeeklyIncreasePct": 10,
    "allowLongRunShareAbove": 0.6,
    "recoveryWeekEvery": 4,
    "recoveryWeekFactor": 0.7,
    "maxLongRunKm": 30,
    "taperWeeks": 3
  },
  "weekPattern": { "quality": "sat", "long": "sun", "strength": ["mon", "wed", "thu"] },
  "phases": [
    { "name": "base",  "fraction": 0.50 },
    { "name": "build", "fraction": 0.35 },
    { "name": "peak",  "fraction": 0.10 },
    { "name": "taper", "fraction": 0.05 }
  ],
  "progression": {
    "long":  { "startKm": "max(longestRecentRunKm + 1, 10)", "peakKm": 30, "stepKm": 1 },
    "quality": { "startKm": 6, "peakKm": 14 }
  },
  "sessions": [
    { "id": "q-base-strides", "phase": "base",  "slot": "quality", "kind": "easy",
      "segments": [ { "type": "easy", "distanceKm": "fill" }, { "type": "strides", "count": 4, "seconds": 20 } ] },
    { "id": "q-base-tempo",   "phase": "base",  "slot": "quality", "kind": "quality",
      "segments": [ { "type": "warmup", "distanceKm": 1.5, "pace": "easy_slow" },
                    { "type": "tempo",  "distanceKm": "progress", "pace": "threshold+5s" },
                    { "type": "cooldown", "distanceKm": 1.5, "pace": "easy_slow" } ] },
    { "id": "l-easy",         "phase": "base",  "slot": "long", "kind": "long",
      "segments": [ { "type": "easy", "distanceKm": "progress", "pace": "easy_slow" } ] },
    { "id": "l-mp-finish",    "phase": "peak",  "slot": "long", "kind": "long",
      "segments": [ { "type": "easy", "distanceKm": "progress-8", "pace": "easy_slow" },
                    { "type": "marathon", "distanceKm": 8, "pace": "goal" } ] }
  ],
  "tests": [ { "week": "fraction:0.55", "kind": "race", "distance_m": 21097, "label": "Half marathon test" } ]
}`;

/** Loose mutation view of a decoded template document (tests only). */
export type MutableDoc = { [key: string]: unknown };

/** A fresh, mutable copy of the §4.1 example document. */
export function baseDoc(): MutableDoc {
  return JSON.parse(EXAMPLE_JSON) as MutableDoc;
}

export function asDoc(value: unknown): MutableDoc {
  return value as MutableDoc;
}

export function asList(value: unknown): MutableDoc[] {
  return value as MutableDoc[];
}

export function target(doc: MutableDoc): MutableDoc {
  return asDoc(doc.target);
}

export function weeks(doc: MutableDoc): MutableDoc {
  return asDoc(doc.weeks);
}

export function constraints(doc: MutableDoc): MutableDoc {
  return asDoc(doc.constraints);
}

export function weekPattern(doc: MutableDoc): MutableDoc {
  return asDoc(doc.weekPattern);
}

export function phases(doc: MutableDoc): MutableDoc[] {
  return asList(doc.phases);
}

export function phase(doc: MutableDoc, index = 0): MutableDoc {
  return phases(doc)[index];
}

export function progression(doc: MutableDoc): MutableDoc {
  return asDoc(doc.progression);
}

export function longProgression(doc: MutableDoc): MutableDoc {
  return asDoc(progression(doc).long);
}

export function qualityProgression(doc: MutableDoc): MutableDoc {
  return asDoc(progression(doc).quality);
}

export function sessions(doc: MutableDoc): MutableDoc[] {
  return asList(doc.sessions);
}

export function session(doc: MutableDoc, index = 0): MutableDoc {
  return sessions(doc)[index];
}

export function segments(doc: MutableDoc, sessionIndex = 0): MutableDoc[] {
  return asList(session(doc, sessionIndex).segments);
}

export function segment(doc: MutableDoc, sessionIndex = 0, segmentIndex = 0): MutableDoc {
  return segments(doc, sessionIndex)[segmentIndex];
}

export function tests(doc: MutableDoc): MutableDoc[] {
  return asList(doc.tests);
}

/** The exact CSV header line the card fixes. */
export const CSV_HEADER = 'week,day,kind,distance_km,segments';

/** Build a CSV source from data rows (one trailing newline, LF only). */
export function csvSource(rows: readonly string[], headerLine = CSV_HEADER): string {
  return [`${headerLine}`, ...rows, ''].join('\n');
}

/** The §4.1 example without `sessions`, i.e. a `TemplateHeader` (REQ-F03-6). */
export function exampleHeader(): TemplateHeader {
  const doc = baseDoc();
  delete doc.sessions;
  return doc as unknown as TemplateHeader;
}

/**
 * Run `run` and return the thrown `TemplateValidationError`. A non-`TemplateValidationError`
 * throw is re-thrown so the test reports the real failure instead of masking it.
 */
export function expectValidationError(run: () => unknown): TemplateValidationError {
  try {
    run();
  } catch (error) {
    if (error instanceof TemplateValidationError) return error;
    throw error;
  }
  throw new Error('expected a TemplateValidationError, but nothing was thrown');
}

/** The issue paths of a rejected document, as reported. */
export function issuePaths(run: () => unknown): string[] {
  return [...expectValidationError(run).issues].map((issue) => issue.path);
}

/** True when `values` is sorted by code unit (the card's deterministic order). */
export function isSorted(values: readonly string[]): boolean {
  return values.every((value, index) => index === 0 || values[index - 1] <= value);
}

/** All issue objects of a rejected document. */
export function issues(run: () => unknown): readonly TemplateIssue[] {
  return expectValidationError(run).issues;
}

/**
 * Every static/dynamic import specifier and re-export module specifier in a
 * TypeScript source, detected from the TypeScript AST (DR-54 form: string
 * literals are ignored by construction, so hostile payloads written as data
 * are not counted as imports while every real specifier is).
 */
export function codeSpecifiers(source: string): string[] {
  const file = ts.createSourceFile(
    'qa-probe.ts',
    source,
    ts.ScriptTarget.ES2022,
    true,
    ts.ScriptKind.TS,
  );
  const found: string[] = [];

  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      const specifier = node.moduleSpecifier;
      if (specifier !== undefined && ts.isStringLiteral(specifier)) found.push(specifier.text);
    } else if (ts.isImportEqualsDeclaration(node)) {
      const reference = node.moduleReference;
      if (
        ts.isExternalModuleReference(reference) &&
        reference.expression !== undefined &&
        ts.isStringLiteral(reference.expression)
      ) {
        found.push(reference.expression.text);
      }
    } else if (ts.isCallExpression(node)) {
      const isDynamicImport = node.expression.kind === ts.SyntaxKind.ImportKeyword;
      const isRequire = ts.isIdentifier(node.expression) && node.expression.text === 'require';
      const first = node.arguments[0];
      if ((isDynamicImport || isRequire) && first !== undefined && ts.isStringLiteral(first)) {
        found.push(first.text);
      }
    }
    ts.forEachChild(node, visit);
  };

  visit(file);
  return found;
}
