/**
 * Phase 04 F04 QA acceptance — determinism, purity and the output envelope
 * (AC-F04-11, REQ-F04-10, REQ-F04-12).
 *
 * Written from the feature card before reading the implementation: identical
 * inputs give a byte-identical plan (deterministic ULIDs and `inputHash`, no clock,
 * no randomness, no I/O); the planner `src` modules import only `@coach/shared`,
 * `@coach/fitness`, relative modules and (tests only) `vitest`; no `zod` import, no
 * `node:`, no `console.`, no `eval`/`Function`, no `Date`/`Math.random`/`fetch`, no
 * `any`; the envelope is `schemaVersion 1`, `createdAt = updatedAt = date T00:00Z`,
 * `deletedAt null`, `templateId`, `version 1` and a `fnv1a32` hash.
 */
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { ulidSchema } from '../../../packages/shared/src/ulid';

import {
  OWNER_GOAL,
  OWNER_MEASURED,
  OWNER_NOW,
  OWNER_PROFILE,
  OWNER_STALE,
  PLANNER_SRC,
  codeSpecifiers,
  fullTemplate,
  generate,
  listFiles,
  readText,
} from './helpers';

/** The exact flat `packages/planner/src` set after Phase 10 F01 (`src` 17 -> 19, DR-123 C). */
const SRC_FILES = [
  'builtin-template.test.ts',
  'config.test.ts',
  'config.ts',
  'diff.test.ts',
  'diff.ts',
  'expression.test.ts',
  'expression.ts',
  'generate-plan.test.ts',
  'generate-plan.ts',
  'ics.test.ts',
  'ics.ts',
  'index.test.ts',
  'index.ts',
  'pace-token.test.ts',
  'pace-token.ts',
  'parse-template.test.ts',
  'parse-template.ts',
  'rebaseline.test.ts',
  'rebaseline.ts',
];

const GENERATE_PLAN_FILES = ['generate-plan.ts', 'generate-plan.test.ts'] as const;

/** The F01 18-pattern purity table, byte-identical (no pattern removed or softened). */
const FORBIDDEN_TOKENS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bDate\.now\b/, 'Date.now'],
  [/\bnew\s+Date\b/, 'new Date'],
  [/\bperformance\.now\b/, 'performance.now'],
  [/\bMath\.random\b/, 'Math.random'],
  [/\beval\s*\(/, 'eval'],
  [/\bnew\s+Function\b/, 'new Function'],
  [/\bFunction\s*\(/, 'Function('],
  [/\bconsole\./, 'console.'],
  [/from\s+['"]node:/, 'node: import'],
  [/\bprocess\./, 'process.'],
  [/\brequire\s*\(/, 'require('],
  [/\bfetch\s*\(/, 'fetch('],
  [/\bXMLHttpRequest\b/, 'XMLHttpRequest'],
  [/\bdangerouslySetInnerHTML\b/, 'dangerouslySetInnerHTML'],
  [/\binnerHTML\s*=/, 'innerHTML sink'],
  [/\blocalStorage\b/, 'localStorage'],
  [/\bwindow\./, 'window.'],
  [/\bdocument\./, 'document.'],
];

const PRODUCTION_MODULES = [
  'config.ts',
  'diff.ts',
  'expression.ts',
  'generate-plan.ts',
  'ics.ts',
  'index.ts',
  'pace-token.ts',
  'parse-template.ts',
  'rebaseline.ts',
];

const COLOCATED_TEST_FILES = [
  'builtin-template.test.ts',
  'config.test.ts',
  'diff.test.ts',
  'expression.test.ts',
  'generate-plan.test.ts',
  'ics.test.ts',
  'index.test.ts',
  'pace-token.test.ts',
  'parse-template.test.ts',
  'rebaseline.test.ts',
];

/**
 * DR-60 A (QA-only, scoped, exact; DR-55 conditions (1)-(5)): the card's single
 * read seam may import exactly `node:fs` — no wildcard, no `node:fs/promises`,
 * no second `node:` specifier and no other exempt file.
 */
const NODE_FS_SEAM_FILE = 'builtin-template.test.ts';
const NODE_FS_SEAM_SPECIFIER = 'node:fs';

function isNodeFsSeam(file: string, specifier: string): boolean {
  return file === NODE_FS_SEAM_FILE && specifier === NODE_FS_SEAM_SPECIFIER;
}

function violations(source: string): string[] {
  return FORBIDDEN_TOKENS.filter(([pattern]) => pattern.test(source)).map(([, label]) => label);
}

/** Strip string/template literals and comments so the table applies to CODE only. */
function stripLiteralsAndComments(source: string): string {
  let out = '';
  let index = 0;
  while (index < source.length) {
    const char = source[index];
    const next = source[index + 1];
    if (char === '/' && next === '/') {
      while (index < source.length && source[index] !== '\n') index += 1;
      out += ' ';
      continue;
    }
    if (char === '/' && next === '*') {
      index += 2;
      while (index < source.length && !(source[index] === '*' && source[index + 1] === '/')) {
        index += 1;
      }
      index += 2;
      out += ' ';
      continue;
    }
    if (char === "'" || char === '"' || char === '`') {
      const quote = char;
      index += 1;
      while (index < source.length) {
        if (source[index] === '\\') {
          index += 2;
          continue;
        }
        if (source[index] === quote) {
          index += 1;
          break;
        }
        index += 1;
      }
      out += ' ';
      continue;
    }
    out += char;
    index += 1;
  }
  return out;
}

describe('AC-F04-11 — packages/planner/src is the exact flat nineteen-file set', () => {
  it('lists exactly the nineteen files, flat, with the exact production/test split', () => {
    expect(listFiles(PLANNER_SRC)).toEqual(SRC_FILES);
    expect([...PRODUCTION_MODULES, ...COLOCATED_TEST_FILES].sort()).toEqual(SRC_FILES);
    expect(PRODUCTION_MODULES.some((file) => file.endsWith('.test.ts'))).toBe(false);
    expect(COLOCATED_TEST_FILES.every((file) => file.endsWith('.test.ts'))).toBe(true);
  });
});

describe('AC-F04-11 — the F04 modules are pure', () => {
  it.each(GENERATE_PLAN_FILES)('%s passes the 18-pattern table as raw text', (file) => {
    expect(violations(readText(join(PLANNER_SRC, file))), file).toEqual([]);
  });

  it('every production module passes the same table as raw text', () => {
    for (const file of PRODUCTION_MODULES) {
      expect(violations(readText(join(PLANNER_SRC, file))), file).toEqual([]);
    }
  });

  it('the colocated tests pass the table once literals and comments are stripped', () => {
    for (const file of COLOCATED_TEST_FILES) {
      expect(
        violations(stripLiteralsAndComments(readText(join(PLANNER_SRC, file)))),
        `${file} must not use a forbidden token as CODE`,
      ).toEqual([]);
    }
  });

  it('the stripped scan still bites on planted code (bite control)', () => {
    for (const [label, planted] of [
      ['eval', "const x = eval('1');"],
      ['new Function', "const f = new Function('return 1');"],
      ['Date.now', 'const t = Date.now();'],
      ['new Date', 'const d = new Date();'],
      ['Math.random', 'const n = Math.random();'],
      ['console.', 'console.log(1);'],
      ['process.', 'process.exit(1);'],
      ['fetch(', "fetch('https://example.test');"],
    ] as ReadonlyArray<readonly [string, string]>) {
      expect(violations(stripLiteralsAndComments(planted)), label).toContain(label);
    }
    // A payload written as a string literal is data, not code.
    expect(violations(stripLiteralsAndComments('const s = "eval(1)";'))).toEqual([]);
    // The node-builtin pattern matches a module specifier, so it bites on raw text.
    expect(violations("import fs from 'node:fs';")).toContain('node: import');
  });

  it('imports only relative modules, @coach/shared, @coach/fitness and vitest in tests', () => {
    // DR-60 A (2): positive pin of the single allowance before it is relied on.
    const seamSpecifiers = codeSpecifiers(readText(join(PLANNER_SRC, NODE_FS_SEAM_FILE)));
    expect(seamSpecifiers).toContain(NODE_FS_SEAM_SPECIFIER);
    expect(seamSpecifiers.filter((specifier) => specifier.startsWith('node:'))).toEqual([
      NODE_FS_SEAM_SPECIFIER,
    ]);

    for (const file of SRC_FILES) {
      for (const specifier of codeSpecifiers(readText(join(PLANNER_SRC, file)))) {
        if (specifier.startsWith('./') || specifier.startsWith('../')) continue;
        if (file.endsWith('.test.ts') && specifier === 'vitest') continue;
        if (isNodeFsSeam(file, specifier)) continue;
        expect(
          ['@coach/shared', '@coach/fitness'].includes(specifier),
          `${file} imports disallowed specifier "${specifier}"`,
        ).toBe(true);
      }
    }
  });

  it('never imports zod, a node builtin or another workspace package', () => {
    for (const file of SRC_FILES) {
      for (const specifier of codeSpecifiers(readText(join(PLANNER_SRC, file)))) {
        expect(specifier, `${file} must not import zod`).not.toMatch(/^zod(\/|$)/);
        if (isNodeFsSeam(file, specifier)) continue;
        expect(specifier, `${file} must not import node:`).not.toMatch(/^node:/);
        if (specifier.startsWith('@coach/')) {
          expect(['@coach/shared', '@coach/fitness']).toContain(specifier);
        }
      }
    }
  });

  it('declares no explicit `any` without an explanatory comment', () => {
    for (const file of SRC_FILES) {
      const lines = readText(join(PLANNER_SRC, file)).split('\n');
      lines.forEach((line, index) => {
        if (!/:\s*any\b|as\s+any\b|<any>|\bany\[\]/.test(line)) return;
        const previous = index > 0 ? lines[index - 1] : '';
        const commented = /\/\/|\/\*/.test(line) || /\/\/|\/\*/.test(previous);
        expect(commented, `${file}:${index + 1} uses any without a comment: ${line.trim()}`).toBe(
          true,
        );
      });
    }
  });

  it('has no `any` at all in the two new F04 files', () => {
    for (const file of GENERATE_PLAN_FILES) {
      const source = readText(join(PLANNER_SRC, file));
      expect(source, file).not.toMatch(/:\s*any\b/);
      expect(source, file).not.toMatch(/as\s+any\b/);
      expect(source, file).not.toMatch(/<any>/);
      expect(source, file).not.toMatch(/\bany\[\]/);
    }
  });

  it('the barrel stays a relative-only re-export with no dynamic code', () => {
    const source = readText(join(PLANNER_SRC, 'index.ts'));
    expect(/from\s+['"](?:zod|@coach\/|node:)/m.test(source)).toBe(false);
    expect(/require\s*\(/.test(source)).toBe(false);
    expect(/^\s*import\s/m.test(source)).toBe(false);
  });
});

describe('REQ-F04-10 — the output envelope and the deterministic identity', () => {
  const { plan } = generate();

  it('is the contracted envelope', () => {
    expect(plan.schemaVersion).toBe(1);
    expect(plan.createdAt).toBe(`${OWNER_NOW}T00:00:00.000Z`);
    expect(plan.updatedAt).toBe(`${OWNER_NOW}T00:00:00.000Z`);
    expect(plan.deletedAt).toBeNull();
    expect(plan.templateId).toBe(fullTemplate().id);
    expect(plan.version).toBe(1);
    expect(ulidSchema.safeParse(plan.id).success).toBe(true);
  });

  it('carries a fnv1a32 inputHash of at most 128 characters', () => {
    expect(plan.inputHash).toMatch(/^fnv1a32:[0-9a-f]{8}$/);
    expect(plan.inputHash.length).toBeLessThanOrEqual(128);
  });

  it('keeps the hash stable for identical inputs and changes it for any changed input', () => {
    const baseline = generate().plan.inputHash;
    expect(generate().plan.inputHash).toBe(baseline);

    const variants = [
      generate({ now: '2026-11-24' }).plan.inputHash,
      generate({ profile: { ...OWNER_PROFILE, avgWeeklyKm4w: 21 } }).plan.inputHash,
      generate({ profile: { ...OWNER_PROFILE, longestRecentRunKm: 13 } }).plan.inputHash,
      generate({ goal: { ...OWNER_GOAL, time_s: 14_401 } }).plan.inputHash,
      generate({ goal: { ...OWNER_GOAL, raceDate: '2027-06-13' } }).plan.inputHash,
      generate({ goal: { ...OWNER_GOAL, distance_m: 42_000 } }).plan.inputHash,
      generate({ vdotInfo: { ...OWNER_STALE, currentVdot: 29.73 } }).plan.inputHash,
      generate({ vdotInfo: OWNER_MEASURED }).plan.inputHash,
    ];

    for (const hash of variants) {
      expect(hash).not.toBe(baseline);
      expect(hash).toMatch(/^fnv1a32:[0-9a-f]{8}$/);
    }
  });

  it('derives every session id deterministically and uniquely', () => {
    const ids = plan.weeks.flatMap((entry) => entry.sessions.map((session) => session.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(ulidSchema.safeParse(id).success, id).toBe(true);
    }
    const second = generate().plan;
    const secondIds = second.weeks.flatMap((entry) => entry.sessions.map((session) => session.id));
    expect(secondIds).toEqual(ids);
  });

  it('produces a byte-identical plan from deeply frozen inputs (no mutation path)', () => {
    const template = fullTemplate();
    const profile = Object.freeze({ ...OWNER_PROFILE });
    const goal = Object.freeze({ ...OWNER_GOAL });
    const vdotInfo = Object.freeze({ ...OWNER_STALE });

    const first = generatePlanFrozen(template, profile, goal, vdotInfo);
    const second = generatePlanFrozen(template, profile, goal, vdotInfo);

    expect(JSON.stringify(second.plan)).toBe(JSON.stringify(first.plan));
    expect(JSON.stringify(first.plan)).toBe(JSON.stringify(generate().plan));
  });
});

/** `generate` with explicit (possibly frozen) arguments. */
function generatePlanFrozen(
  template: ReturnType<typeof fullTemplate>,
  profile: typeof OWNER_PROFILE,
  goal: typeof OWNER_GOAL,
  vdotInfo: typeof OWNER_STALE,
) {
  return generate({ template, profile, goal, vdotInfo });
}
