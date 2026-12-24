/**
 * Phase 11 F01 — QA barrel pins (AC-F01-1; REQ-F01-1; DR-131 A, DR-133 C).
 *
 * `packages/shared/src/demo/index.ts` is a relative re-export barrel only: the
 * exact four runtime names (`DEMO_SEED`, `DEMO_PROFILE`, `generateDemoData`,
 * `demoDatasetCounts`) plus the three type-only names (`DemoData`,
 * `DemoDataCounts`, `GenerateDemoDataInput`) from `./generator`.
 * `packages/shared/src/index.ts` gains exactly one re-export line
 * (`export * from './demo';`) and keeps every pre-F01 line untouched; the
 * colocated `index.test.ts` names the four new runtime symbols.
 *
 * Deterministic, read-only, no network.
 * Run: node --test --test-concurrency=1 tests/phase-11/f01-demo-data-generator/*.test.mjs
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');
const sharedSrc = path.join(repoRoot, 'packages', 'shared', 'src');
const demoBarrelPath = path.join(sharedSrc, 'demo', 'index.ts');
const packageBarrelPath = path.join(sharedSrc, 'index.ts');
const packageBarrelTestPath = path.join(sharedSrc, 'index.test.ts');

/** The exact four runtime names added to `@coach/shared` (DR-131 A). */
const EXPECTED_RUNTIME_EXPORTS = [
  'DEMO_PROFILE',
  'DEMO_SEED',
  'demoDatasetCounts',
  'generateDemoData',
];

/** The three type-only exports from `./generator` (F01 Interface Contract). */
const EXPECTED_TYPE_EXPORTS = ['DemoData', 'DemoDataCounts', 'GenerateDemoDataInput'];

/** The 24 pre-F01 re-export lines of `packages/shared/src/index.ts` (unchanged). */
const PRE_F01_BARREL_LINES = [
  "export * from './date/local-date';",
  "export * from './date/week';",
  "export * from './domain/activity';",
  "export * from './domain/adjustment';",
  "export * from './domain/advice';",
  "export * from './domain/agent';",
  "export * from './domain/goal';",
  "export * from './domain/plan';",
  "export * from './domain/profile';",
  "export * from './domain/settings';",
  "export * from './domain/strength';",
  "export * from './domain/template';",
  "export * from './primitives';",
  "export * from './records';",
  "export * from './review/config';",
  "export * from './review/enums';",
  "export * from './review/late';",
  "export * from './review/pain';",
  "export * from './review/schemas';",
  "export * from './review/translation.en';",
  "export * from './text';",
  "export * from './units/duration';",
  "export * from './units/pace';",
  "export * from './ulid';",
];

const DEMO_BARREL_LINE = "export * from './demo';";

function readText(file) {
  return readFileSync(file, 'utf8');
}

function stripComments(source) {
  let output = '';
  let index = 0;
  while (index < source.length) {
    const char = source[index];
    const next = source[index + 1];
    if (char === '"' || char === "'" || char === '`') {
      const quote = char;
      output += char;
      index += 1;
      while (index < source.length) {
        const inner = source[index];
        output += inner;
        index += 1;
        if (inner === '\\') {
          if (index < source.length) {
            output += source[index];
            index += 1;
          }
          continue;
        }
        if (inner === quote) {
          break;
        }
      }
      continue;
    }
    if (char === '/' && next === '/') {
      while (index < source.length && source[index] !== '\n') {
        index += 1;
      }
      continue;
    }
    if (char === '/' && next === '*') {
      index += 2;
      while (index < source.length && !(source[index] === '*' && source[index + 1] === '/')) {
        index += 1;
      }
      index += 2;
      continue;
    }
    output += char;
    index += 1;
  }
  return output;
}

function barrelStatements(source) {
  return stripComments(source)
    .split(';')
    .map((statement) => statement.replace(/\s+/g, ' ').trim())
    .filter((statement) => statement.length > 0);
}

function runtimeExportsOf(source) {
  return [...stripComments(source).matchAll(/^export\s+\{([^}]*)\}\s+from/gm)]
    .flatMap((match) => match[1].split(','))
    .map((name) => name.trim())
    .filter((name) => name.length > 0)
    .sort();
}

function typeExportsFrom(source, module) {
  const pattern = new RegExp(
    `^export\\s+type\\s*\\{([^}]*)\\}\\s+from\\s+['"]\\./${module}['"]`,
    'gm',
  );
  return [...stripComments(source).matchAll(pattern)]
    .flatMap((match) => match[1].split(','))
    .map((name) => name.trim())
    .filter((name) => name.length > 0)
    .sort();
}

function allTypeExportsOf(source) {
  return [...stripComments(source).matchAll(/^export\s+type\s*\{([^}]*)\}\s+from/gm)]
    .flatMap((match) => match[1].split(','))
    .map((name) => name.trim())
    .filter((name) => name.length > 0)
    .sort();
}

const BARREL_STATEMENT_GRAMMAR =
  /^export\s+(?:type\s+)?(?:\*(?:\s+as\s+\w+)?|\{[^}]*\})\s+from\s+['"]\.\/[\w./-]+['"];?$/;

describe('REQ-F01-1 / DR-131 A — demo/index.ts is a relative re-export barrel only', () => {
  const source = readText(demoBarrelPath);

  it('re-exports relative modules only, with no import line, default export or external specifier', () => {
    const statements = barrelStatements(source);
    assert.ok(statements.length > 0, 'demo/index.ts must re-export the demo modules');
    for (const statement of statements) {
      assert.match(
        statement,
        BARREL_STATEMENT_GRAMMAR,
        `unexpected barrel statement: ${statement}`,
      );
    }
    assert.equal(/^\s*export\s+default\s/m.test(source), false);
    assert.equal(/^\s*import\s/m.test(source), false);
    assert.equal(/from\s+['"](?:zod|@coach\/|node:)/m.test(source), false);
    assert.equal(/\brequire\s*\(/.test(source), false);
  });

  it('exports exactly the four runtime names and the three type-only names from ./generator', () => {
    assert.equal(EXPECTED_RUNTIME_EXPORTS.length, 4);
    assert.deepEqual(runtimeExportsOf(source), [...EXPECTED_RUNTIME_EXPORTS].sort());
    assert.deepEqual(typeExportsFrom(source, 'generator'), [...EXPECTED_TYPE_EXPORTS].sort());
    assert.deepEqual(allTypeExportsOf(source), [...EXPECTED_TYPE_EXPORTS].sort());
  });
});

describe('REQ-F01-1 — packages/shared/src/index.ts gains exactly one re-export line', () => {
  const source = readText(packageBarrelPath);

  it('adds exactly export * from ./demo and keeps the 24 pre-F01 lines unchanged', () => {
    const lines = source
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && !line.startsWith('//'));

    assert.equal(PRE_F01_BARREL_LINES.length, 24);
    assert.equal(lines.length, 25);
    assert.equal(lines.filter((line) => line === DEMO_BARREL_LINE).length, 1);
    assert.deepEqual([...lines].sort(), [...PRE_F01_BARREL_LINES, DEMO_BARREL_LINE].sort());
    for (const line of lines) {
      assert.match(line, BARREL_STATEMENT_GRAMMAR, `unexpected package barrel line: ${line}`);
    }
    assert.equal(/^\s*import\s/m.test(source), false, 'the barrel must not import anything');
    assert.equal(/^\s*export\s+default\s/m.test(source), false);
    assert.equal(/PACKAGE_NAME/.test(source), false);
  });
});

describe('REQ-F01-1 — the colocated barrel test names the four new runtime symbols', () => {
  it('keeps packages/shared/src/index.test.ts naming DEMO_SEED, DEMO_PROFILE, generateDemoData and demoDatasetCounts', () => {
    const source = readText(packageBarrelTestPath);
    for (const name of EXPECTED_RUNTIME_EXPORTS) {
      assert.equal(source.includes(name), true, `index.test.ts must name ${name}`);
    }
    assert.match(source, /expect\s*\(/);
  });
});

describe('guard bite control — the barrel extractors are not a no-op', () => {
  it('extracts planted runtime and type exports and rejects a planted import', () => {
    const planted = [
      "export { alpha, beta } from './a';",
      "export type { Gamma, Delta } from './generator';",
      '',
    ].join('\n');

    assert.deepEqual(runtimeExportsOf(planted), ['alpha', 'beta']);
    assert.deepEqual(typeExportsFrom(planted, 'generator'), ['Delta', 'Gamma']);
    assert.deepEqual(allTypeExportsOf(planted), ['Delta', 'Gamma']);
    assert.equal(
      barrelStatements(planted).every((statement) => BARREL_STATEMENT_GRAMMAR.test(statement)),
      true,
    );

    const plantedImport = "import { z } from 'zod';\nexport { a } from './a';";
    assert.equal(
      barrelStatements(plantedImport).every((statement) =>
        BARREL_STATEMENT_GRAMMAR.test(statement),
      ),
      false,
    );
  });
});
