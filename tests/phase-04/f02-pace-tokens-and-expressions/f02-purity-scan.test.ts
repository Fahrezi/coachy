/**
 * Phase 04 F02 QA acceptance — purity source scan with bite controls
 * (REQ-F02-7, AC-F02-6).
 *
 * Written from the feature card before reading the implementation. Scans the
 * two F02 production modules only (not the colocated tests): no eval /
 * Function / dynamic RegExp / clock / randomness / console / I/O / imports.
 */
import { describe, expect, it } from 'vitest';

import {
  PLANNER_SRC,
  PURITY_RULES,
  importSpecifiers,
  purityViolations,
  readText,
  stripComments,
} from './helpers';

const MODULES = ['pace-token.ts', 'expression.ts'] as const;

describe('AC-F02-6 — the F02 modules are hand-written, pure and import nothing', () => {
  for (const moduleName of MODULES) {
    const source = readText(`${PLANNER_SRC}/${moduleName}`);

    it(`${moduleName} imports nothing (no workspace, no zod, no node builtin)`, () => {
      expect(importSpecifiers(source)).toEqual([]);
      expect(stripComments(source)).not.toMatch(/\bfrom\s+['"]/);
      expect(stripComments(source)).not.toMatch(/\brequire\s*\(/);
      expect(stripComments(source)).not.toMatch(/\bexport\s+\*\s+from\b/);
    });

    it(`${moduleName} has no eval, Function, dynamic RegExp, clock, randomness, console or I/O`, () => {
      expect(purityViolations(source)).toEqual([]);
    });
  }

  it('pace-token.ts uses a module-level anchored regex literal (never a dynamic RegExp)', () => {
    const source = readText(`${PLANNER_SRC}/pace-token.ts`);
    // An anchored literal regex `^...$` exists in code.
    expect(stripComments(source)).toMatch(/\/[^/\n]*\^[^/\n]*\$[^/\n]*\//);
    expect(stripComments(source)).not.toMatch(/\bnew\s+RegExp\b/);
    expect(stripComments(source)).not.toMatch(/\bRegExp\s*\(/);
  });

  it('neither module carries hidden dynamic code or HTML sinks', () => {
    for (const moduleName of MODULES) {
      const code = stripComments(readText(`${PLANNER_SRC}/${moduleName}`));
      for (const forbidden of [
        /\beval\s*\(/,
        /\bnew\s+Function\b|\bFunction\s*\(/,
        /\bRegExp\s*\(/,
        /\binnerHTML\b/,
        /\bdangerouslySetInnerHTML\b/,
        /\bdocument\b/,
        /\bwindow\b/,
        /\bimportScripts\b/,
        /\bWebAssembly\b/,
        /\bAtomics\b/,
      ]) {
        expect(code, `${moduleName} matched ${String(forbidden)}`).not.toMatch(forbidden);
      }
    }
  });
});

describe('AC-F02-6 — bite controls: every scan rule fires on a planted source', () => {
  const PLANTS: Array<[string, string]> = [
    ['eval', "const x = eval('1');"],
    ['new Function', "const f = new Function('return 1');"],
    ['new Function', "const f = Function('return 1');"],
    ['dynamic RegExp', 'const r = new RegExp(userInput);'],
    ['clock', 'const t = Date.now();'],
    ['clock', 'const t = new Date();'],
    ['clock', 'const t = performance.now();'],
    ['randomness', 'const n = Math.random();'],
    ['console', 'console.log(1);'],
    ['io', "fetch('https://example.test');"],
    ['io', 'process.exit(1);'],
    ['io', "require('fs');"],
    ['io', 'globalThis.__x = 1;'],
    ['node builtin', "import fs from 'node:fs';"],
  ];

  for (const [label, source] of PLANTS) {
    it(`flags a planted ${label} sample (${source.slice(0, 28)})`, () => {
      expect(purityViolations(source)).toContain(label);
    });
  }

  it('every rule in the table is exercised by at least one plant', () => {
    const labels = new Set(PLANTS.flatMap(([, source]) => purityViolations(source)));
    for (const rule of PURITY_RULES) {
      expect(labels, `rule ${rule.label} has no bite plant`).toContain(rule.label);
    }
  });

  it('flags every import form (static, dynamic, require)', () => {
    expect(importSpecifiers("import { x } from '@coach/shared';")).toEqual(['@coach/shared']);
    expect(importSpecifiers("import fs from 'node:fs';")).toEqual(['node:fs']);
    expect(importSpecifiers("const z = await import('zod');")).toEqual(['zod']);
    expect(importSpecifiers("const fs = require('fs');")).toEqual(['fs']);
    expect(importSpecifiers('export const x = 1;')).toEqual([]);
  });

  it('does not flag an allowed anchored regex literal or division', () => {
    expect(purityViolations('const RE = /^(a|b)$/; const x = 1 / 2;')).toEqual([]);
  });
});
