/**
 * Phase 04 F03 QA acceptance — AC-F03-10 (purity and "no zod import" of
 * `packages/planner/src`).
 *
 * Written from the feature card before reading the implementation: no `eval`,
 * `Function`, dynamic `RegExp`, clock, randomness, `console.`, I/O or `node:`
 * builtin in the planner's production modules; imports are relative modules,
 * `@coach/shared`, `@coach/fitness` and (colocated tests only) `vitest`; the
 * planner never imports `zod`.
 */
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { PLANNER_SRC, codeSpecifiers, listFiles, readText } from './helpers';

/** The exact nine production modules after Phase 10 F01 (F01 adds `ics.ts`). */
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

/** The exact flat nineteen-file `src` set after Phase 10 F01 (DR-123 C: 17 -> 19). */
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

/** AC-F03-10 / AC-F03-5 purity table (the F01 18-pattern table + dynamic RegExp). */
const FORBIDDEN_TOKENS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bDate\.now\b/, 'Date.now'],
  [/\bnew\s+Date\b/, 'new Date'],
  [/\bperformance\.now\b/, 'performance.now'],
  [/\bMath\.random\b/, 'Math.random'],
  [/\beval\s*\(/, 'eval'],
  [/\bnew\s+Function\b/, 'new Function'],
  [/\bFunction\s*\(/, 'Function('],
  [/\bnew\s+RegExp\b/, 'new RegExp'],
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

const violations = (source: string): string[] =>
  FORBIDDEN_TOKENS.filter(([pattern]) => pattern.test(source)).map(([, label]) => label);

describe('AC-F03-10 — packages/planner/src is the exact flat nineteen-file set', () => {
  it('lists exactly the nineteen files, flat, and the exact production/test split', () => {
    expect(listFiles(PLANNER_SRC)).toEqual(SRC_FILES);
    expect([...PRODUCTION_MODULES, ...COLOCATED_TEST_FILES].sort()).toEqual(SRC_FILES);
    expect(PRODUCTION_MODULES.some((file) => file.endsWith('.test.ts'))).toBe(false);
    expect(COLOCATED_TEST_FILES.every((file) => file.endsWith('.test.ts'))).toBe(true);
  });
});

describe('AC-F03-10 — no dynamic code, clock, randomness, logging or I/O in production modules', () => {
  it.each(PRODUCTION_MODULES)('%s passes the purity table as raw text', (file) => {
    expect(violations(readText(join(PLANNER_SRC, file))), file).toEqual([]);
  });

  it('the table still bites on planted code (bite control)', () => {
    for (const [label, planted] of [
      ['eval', "const x = eval('1');"],
      ['new Function', "const f = new Function('return 1');"],
      ['new RegExp', "const r = new RegExp('^a');"],
      ['Date.now', 'const t = Date.now();'],
      ['Math.random', 'const n = Math.random();'],
      ['console.', 'console.log(1);'],
      ['node: import', "import fs from 'node:fs';"],
      ['process.', 'process.exit(1);'],
      ['require(', "const fs = require('fs');"],
      ['fetch(', "fetch('https://example.test');"],
    ] as ReadonlyArray<readonly [string, string]>) {
      expect(violations(planted), label).toContain(label);
    }
    // A payload written as a string literal is still a raw-text match in a
    // PRODUCTION module (the colocated tests are scanned by AST/specifier arms
    // instead, because AC-F03-5 requires those literals to exist there).
    expect(violations('const payload = "eval(1)";')).toContain('eval');
  });
});

describe('AC-F03-10 — import allowlist and no zod dependency', () => {
  const files = SRC_FILES;

  it('every import specifier is relative, @coach/shared, @coach/fitness or vitest in tests', () => {
    // DR-60 A (2): positive pin of the single allowance before it is relied on.
    const seamSpecifiers = codeSpecifiers(readText(join(PLANNER_SRC, NODE_FS_SEAM_FILE)));
    expect(seamSpecifiers).toContain(NODE_FS_SEAM_SPECIFIER);
    expect(seamSpecifiers.filter((specifier) => specifier.startsWith('node:'))).toEqual([
      NODE_FS_SEAM_SPECIFIER,
    ]);

    for (const file of files) {
      const specifiers = codeSpecifiers(readText(join(PLANNER_SRC, file)));
      for (const specifier of specifiers) {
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
    for (const file of files) {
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

  it('the AST import scan ignores string-literal payloads but catches real specifiers (bite control)', () => {
    expect(codeSpecifiers("import fs from 'fs';")).toContain('fs');
    expect(codeSpecifiers("export * from 'node:fs';")).toContain('node:fs');
    expect(codeSpecifiers("const fs = require('fs');")).toContain('fs');
    expect(codeSpecifiers("const mod = await import('fs');")).toContain('fs');
    expect(codeSpecifiers('import type { X } from "@coach/shared";')).toContain('@coach/shared');

    // The exact payloads AC-F03-5 requires to exist as data are not counts.
    expect(codeSpecifiers('const s = \'require("fs")\';')).toEqual([]);
    expect(codeSpecifiers('const s = "import(\'fs\')";')).toEqual([]);
    // Commented-out imports are not import declarations in the AST.
    expect(codeSpecifiers("// import fs from 'fs';")).toEqual([]);
  });

  it('no colocated test is skipped, focused or expected-fail', () => {
    const qaFiles = listFiles(import.meta.dirname).filter((name) => /\.test\.ts$/.test(name));
    expect(qaFiles.length).toBeGreaterThan(0);
    for (const file of qaFiles) {
      const source = readText(join(import.meta.dirname, file));
      expect(source, `${file} must not use only/skip/todo`).not.toMatch(
        /\b(?:describe|it|test)\.(?:only|skip|todo)\s*\(|\bx(?:describe|it|test)\s*\(/,
      );
    }
  });
});
