/**
 * Phase 04 F03 QA acceptance — AC-F03-11 (the barrel surface) and
 * REQ-F03-8 (types + relative-only re-exports).
 *
 * Written from the feature card before reading the implementation: the barrel
 * gains exactly `parseTemplate` and `TemplateValidationError` at runtime (4 -> 6
 * names) plus the four F03 types, and `packages/planner/src/index.test.ts` pins
 * the same exact array.
 */
import { describe, expect, it } from 'vitest';

import * as barrel from '../../../packages/planner/src/index';
import {
  TemplateValidationError,
  parseTemplate,
  type ParseTemplateOptions,
  type TemplateFormat,
  type TemplateHeader,
  type TemplateIssue,
} from '../../../packages/planner/src/parse-template';
import { PLANNER_SRC, asDoc, baseDoc, exampleHeader, readText, session } from './helpers';

const RUNTIME_SURFACE = [
  'PLANNER_LIMITS',
  'TemplateValidationError',
  'buildPlanIcs',
  'diffPlans',
  'evaluateExpression',
  'generatePlan',
  'parseExpression',
  'parsePaceToken',
  'parseTemplate',
  'rebaselinePlan',
];

describe('AC-F03-11 — the barrel carries the contracted runtime surface', () => {
  it('exposes exactly ten runtime names (6 after F03 + 1 F04 + 2 F06 + 1 Phase 10 F01, additive)', () => {
    expect(Object.keys(barrel).sort()).toEqual(RUNTIME_SURFACE);
    expect(Object.keys(barrel)).toHaveLength(10);
  });

  it('re-exports parseTemplate and TemplateValidationError by identity', () => {
    expect(barrel.parseTemplate).toBe(parseTemplate);
    expect(barrel.TemplateValidationError).toBe(TemplateValidationError);
  });

  it('parses and throws through the barrel', () => {
    const parsed = barrel.parseTemplate(barrelTemplateSource(), {
      format: 'json' satisfies TemplateFormat,
    } satisfies ParseTemplateOptions);
    expect(asDoc(parsed)).toStrictEqual(baseDoc());

    const doc = baseDoc();
    session(doc).phase = 'nowhere';
    expect(() => barrel.parseTemplate(JSON.stringify(doc))).toThrow(barrel.TemplateValidationError);
  });

  it('serves the four F03 types with the contracted shapes', () => {
    const issue: TemplateIssue = { path: '$', message: 'fixed message' };
    const header: TemplateHeader = exampleHeader();
    const options: ParseTemplateOptions = { format: 'csv', header };
    const format: TemplateFormat = options.format ?? 'json';

    expect(Object.keys(issue).sort()).toEqual(['message', 'path']);
    expect(format).toBe('csv');
    expect(Object.keys(header)).not.toContain('sessions');
  });
});

describe('AC-F03-11 — index.ts stays a relative-only re-export barrel', () => {
  const source = readText(`${PLANNER_SRC}/index.ts`);
  const lines = source
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('//'));

  it('only re-exports relative modules (type-aware)', () => {
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) {
      expect(line, `unexpected barrel line: ${line}`).toMatch(
        /^export\s+(?:\*(?:\s+as\s+\w+)?|(?:type\s+)?\{[^}]*\})\s+from\s+['"]\.\/[\w./-]+['"];?$/,
      );
    }
  });

  it('re-exports ./parse-template including the four F03 types', () => {
    const exportLines = lines.filter((line) => /['"]\.\/parse-template['"]/.test(line));
    expect(exportLines.length).toBeGreaterThan(0);
    for (const typeName of [
      'TemplateFormat',
      'TemplateIssue',
      'TemplateHeader',
      'ParseTemplateOptions',
    ]) {
      expect(
        exportLines.some((line) => line.includes(typeName)),
        `${typeName} must be re-exported from ./parse-template`,
      ).toBe(true);
    }
    expect(source).toMatch(/parseTemplate/);
    expect(source).toMatch(/TemplateValidationError/);
  });

  it('carries no import line, no external specifier and no PACKAGE_NAME', () => {
    expect(/PACKAGE_NAME/.test(source)).toBe(false);
    expect(/^\s*import\s/m.test(source)).toBe(false);
    expect(/from\s+['"](?:zod|@coach\/|node:)/m.test(source)).toBe(false);
    expect(/require\s*\(/.test(source)).toBe(false);
  });
});

describe('AC-F03-11 — the dev-owned index.test.ts pins the same exact surface', () => {
  it('pins the ten runtime names as a flat exact array', () => {
    const testSource = readText(`${PLANNER_SRC}/index.test.ts`);
    const arrays = [...testSource.matchAll(/\[\s*((?:'[^'\n]*'\s*,?\s*)+)\]/g)]
      .map((match) => [...match[1].matchAll(/'([^']+)'/g)].map((item) => item[1]).sort())
      .filter((names) => names.length > 0);

    expect(arrays).toContainEqual(RUNTIME_SURFACE);
    for (const name of ['parseTemplate', 'TemplateValidationError']) {
      expect(testSource).toContain(name);
    }
    expect(testSource).toMatch(/PACKAGE_NAME/);
    expect(testSource).toMatch(/toBe\(false\)/);
  });
});

/** The §4.1 example, re-read so this file has no shared fixture state. */
function barrelTemplateSource(): string {
  return JSON.stringify(baseDoc());
}
