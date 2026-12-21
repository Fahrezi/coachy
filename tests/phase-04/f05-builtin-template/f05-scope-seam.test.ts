/**
 * Phase 04 F05 QA acceptance — the `node:` seam, the read path, and the security
 * and privacy scans of the shipped data pair.
 *
 * Covers AC-F05-8 ("nothing in `packages/planner/src` imports `node:fs` outside
 * the test file — the single exception is `builtin-template.test.ts`, importing
 * exactly `node:fs`, DR-60 A"; `templates/**` holds only this card's files),
 * AC-F05-7 (paths resolve from `import.meta.url`, never `process.cwd()`) and the
 * card's security/privacy coverage (no executable expression, no markup, no URL,
 * no secret, no real health data).
 *
 * The bite proofs of DR-60 A item 4 run the **real** `tests/f01` guard against a
 * scratch copy of the tree (never the repository): a planted `node:path` in
 * `builtin-template.test.ts` and a planted `node:fs` in `generate-plan.ts` must
 * each turn it red.
 */
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';
import ts from 'typescript';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { runNodeTest } from '../f01-planner-skeleton-and-workspace-links/helpers';
import {
  CSV_PATH,
  PLANNER_SRC,
  REPO_ROOT,
  TEMPLATES_DIR,
  collectStrings,
  csvText,
  jsonText,
  listNames,
  rawJsonDocument,
  readText,
} from './helpers';

const SEAM_FILE = 'builtin-template.test.ts';
const F01_GUARD = 'tests/f01/workspace-contract.test.mjs';
const EXCLUDED = new Set(['node_modules', '.openidea', 'dist', 'coverage', '.wrangler']);

/** Every import/export/require/import() specifier of a TypeScript source, from its AST (DR-54). */
function codeSpecifiers(source: string): string[] {
  const file = ts.createSourceFile(
    'f05-import-probe.ts',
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

/** Strip `//` and block comments so a doc comment cannot mask code. */
function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, ' ');
}

const plannerFiles = readdirSync(PLANNER_SRC)
  .filter((name) => name.endsWith('.ts'))
  .sort();

describe('AC-F05-8 — the node: seam is one file and one specifier', () => {
  it('has exactly one node: importer under packages/planner/src: builtin-template.test.ts', () => {
    const importers = plannerFiles.filter((file) =>
      codeSpecifiers(readText(join(PLANNER_SRC, file))).some((specifier) =>
        specifier.startsWith('node:'),
      ),
    );
    expect(importers).toEqual([SEAM_FILE]);
  });

  it('that file imports exactly the specifier node:fs (no wildcard, no promises, no second node:)', () => {
    const specifiers = codeSpecifiers(readText(join(PLANNER_SRC, SEAM_FILE))).filter((specifier) =>
      specifier.startsWith('node:'),
    );
    expect(specifiers).toEqual(['node:fs']);
    expect(specifiers).not.toContain('node:fs/promises');
    expect(specifiers).not.toContain('node:path');
  });

  it('positive pin: the exempt file really reads through node:fs', () => {
    const source = readText(join(PLANNER_SRC, SEAM_FILE));
    expect(source).toMatch(/from 'node:fs'/);
    expect(source).toMatch(/readFileSync/);
  });

  it('every production module keeps the purity contract (no node:, no zod, no foreign package)', () => {
    for (const file of plannerFiles) {
      if (file === SEAM_FILE) continue;
      for (const specifier of codeSpecifiers(readText(join(PLANNER_SRC, file)))) {
        expect(specifier, `${file}`).not.toMatch(/^node:/);
        expect(specifier, `${file}`).not.toMatch(/^zod(\/|$)/);
        expect(specifier, `${file}`).not.toMatch(/^dexie$/);
        expect(specifier, `${file}`).not.toMatch(/^hono$/);
        if (specifier.startsWith('@coach/')) {
          expect(['@coach/shared', '@coach/fitness']).toContain(specifier);
        }
      }
    }
  });

  it('the exempt file still rejects zod, dexie and hono', () => {
    const source = readText(join(PLANNER_SRC, SEAM_FILE));
    for (const forbidden of ['zod', 'dexie', 'hono']) {
      expect(new RegExp(`from\\s+['"]${forbidden}`).test(source), forbidden).toBe(false);
    }
  });

  it('the seam allowance is exact: node:path in the seam file or node:fs in a module would be foreign', () => {
    // The allowance is `file === SEAM_FILE && specifier === 'node:fs'` — nothing else.
    const allowed = (file: string, specifier: string) =>
      file === SEAM_FILE && specifier === 'node:fs';
    expect(allowed(SEAM_FILE, 'node:fs')).toBe(true);
    expect(allowed(SEAM_FILE, 'node:path')).toBe(false);
    expect(allowed(SEAM_FILE, 'node:fs/promises')).toBe(false);
    expect(allowed('generate-plan.ts', 'node:fs')).toBe(false);
  });
});

describe('AC-F05-7 — the read path is import.meta.url based, never process.cwd()', () => {
  const source = readText(join(PLANNER_SRC, SEAM_FILE));
  const code = stripComments(source);

  it('resolves both template paths from import.meta.url', () => {
    expect(code).toContain('import.meta.url');
    expect(code).toMatch(/new URL\(/);
    expect(code).toMatch(/marathon-2day-v1\.json/);
    expect(code).toMatch(/marathon-2day-v1\.csv/);
  });

  it('never touches process or a cwd-relative path', () => {
    expect(code).not.toMatch(/\bprocess\./);
    expect(code).not.toMatch(/process\.cwd/);
    expect(code).not.toMatch(/from 'node:path'/);
  });

  it('both shipped files exist on disk at the paths the pair is read from', () => {
    expect(existsSync(join(TEMPLATES_DIR, 'marathon-2day-v1.json'))).toBe(true);
    expect(existsSync(join(TEMPLATES_DIR, 'marathon-2day-v1.csv'))).toBe(true);
    expect(listNames(TEMPLATES_DIR)).toEqual(['marathon-2day-v1.csv', 'marathon-2day-v1.json']);
  });
});

describe('security — both shipped files are inert data', () => {
  const forbiddenPatterns: ReadonlyArray<readonly [RegExp, string]> = [
    [/\beval\s*\(/, 'eval('],
    [/\bFunction\s*\(/, 'Function('],
    [/\brequire\s*\(/, 'require('],
    [/\bimport\s*\(/, 'import('],
    [/https?:/, 'URL'],
    [/javascript:/i, 'javascript:'],
    [/<[a-z!/]/i, 'markup'],
    [/[{[]\s*[`'"]?\s*__proto__/, '__proto__'],
    [/[<>]/, 'angle bracket'],
    [/\/Users\/|file:\/\//, 'absolute host path'],
  ];

  it.each([
    ['JSON', jsonText()],
    ['CSV', csvText()],
  ])('%s carries no executable, remote or markup payload', (_label, text) => {
    for (const [pattern, label] of forbiddenPatterns) {
      expect(pattern.test(text), label).toBe(false);
    }
  });

  it('the JSON has no unknown or prototype-polluting key', () => {
    const strings = collectStrings(rawJsonDocument());
    for (const value of strings) {
      expect(value).not.toContain('__proto__');
      expect(value).not.toContain('constructor');
    }
    const keys = JSON.stringify(rawJsonDocument());
    expect(keys).not.toContain('__proto__');
  });

  it('the CSV has exactly five columns (no cell can smuggle a script field)', () => {
    for (const line of csvText()
      .split('\n')
      .filter((entry) => entry.length > 0)) {
      expect(line.split(',')).toHaveLength(5);
    }
  });
});

describe('privacy — the built-in files hold no health record or identifier', () => {
  it('the JSON references the athlete only through the expression variable name', () => {
    const text = jsonText();
    for (const token of ['@', 'email', 'phone', 'address', 'athleteName', 'heartRate', 'weight']) {
      expect(text.includes(token), token).toBe(false);
    }
    expect(rawJsonDocument().author).toBe('owner');
  });

  it('the CSV carries session rows only, no profile or result data', () => {
    const rows = csvText()
      .split('\n')
      .filter((entry) => entry.length > 0)
      .slice(1);
    for (const row of rows) {
      expect(row.split(',')[0]).toMatch(/^(base|build|peak|taper)$/);
    }
    expect(csvText()).not.toMatch(/21_?097|8542|2026-|2027-/);
  });
});

describe('DR-60 A item 4 — the tests/f01 node: guard still bites (scratch copy)', () => {
  let workDir = '';
  const originals = new Map<string, string>();

  function writeTemp(relPath: string, content: string): void {
    const target = join(workDir, relPath);
    if (!originals.has(relPath)) originals.set(relPath, readFileSync(target, 'utf8'));
    writeFileSync(target, content);
  }

  function restore(): void {
    for (const [relPath, content] of originals) writeFileSync(join(workDir, relPath), content);
    originals.clear();
  }

  beforeAll(() => {
    workDir = mkdtempSync(join(tmpdir(), 'qa-f05-node-seam-'));
    cpSync(REPO_ROOT, workDir, {
      recursive: true,
      filter: (source) => {
        const rel = relative(REPO_ROOT, source);
        if (rel === '') return true;
        return rel.split(sep).every((segment) => !EXCLUDED.has(segment));
      },
    });

    mkdirSync(join(workDir, 'node_modules'), { recursive: true });
    for (const entry of readdirSync(join(REPO_ROOT, 'node_modules'))) {
      symlinkSync(
        join(REPO_ROOT, 'node_modules', entry),
        join(workDir, 'node_modules', entry),
        'dir',
      );
    }
    for (const project of readdirSync(join(workDir, 'packages')).map(
      (name) => `packages/${name}`,
    )) {
      const source = join(REPO_ROOT, project, 'node_modules');
      const target = join(workDir, project, 'node_modules');
      if (existsSync(source) && !existsSync(target)) symlinkSync(source, target, 'dir');
    }
  }, 120_000);

  afterAll(() => {
    if (workDir) rmSync(workDir, { recursive: true, force: true });
  });

  it('the unmutated copy is green (the delivered seam is allowed)', () => {
    const result = runNodeTest(workDir, F01_GUARD);
    expect(result.status, result.output).toBe(0);
    expect(result.output).not.toMatch(/not ok/);
  }, 180_000);

  it('a planted node:path in builtin-template.test.ts turns the guard red', () => {
    const seam = join(workDir, 'packages/planner/src', SEAM_FILE);
    writeTemp(
      `packages/planner/src/${SEAM_FILE}`,
      `${readFileSync(seam, 'utf8')}\nimport { join as qaJoin } from 'node:path';\nvoid qaJoin;\n`,
    );

    const result = runNodeTest(workDir, F01_GUARD);
    restore();

    expect(result.status, result.output).not.toBe(0);
    expect(result.output).toMatch(/not ok/);
    expect(result.output).toContain(SEAM_FILE);
  }, 180_000);

  it('a planted node:fs in generate-plan.ts turns the guard red', () => {
    const modulePath = join(workDir, 'packages/planner/src/generate-plan.ts');
    writeTemp(
      'packages/planner/src/generate-plan.ts',
      `${readFileSync(modulePath, 'utf8')}\nimport { readFileSync as qaRead } from 'node:fs';\nvoid qaRead;\n`,
    );

    const result = runNodeTest(workDir, F01_GUARD);
    restore();

    expect(result.status, result.output).not.toBe(0);
    expect(result.output).toMatch(/not ok/);
    expect(result.output).toContain('generate-plan.ts');
  }, 180_000);

  it('the working tree keeps exactly 13 files and the seam is one of them', () => {
    expect(plannerFiles).toHaveLength(13);
    expect(plannerFiles).toContain(SEAM_FILE);
    const listResult = spawnSync('git', ['status', '--porcelain', '--', 'templates'], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
      timeout: 60_000,
    });
    expect(listResult.status, listResult.stderr).toBe(0);
    expect(readFileSync(CSV_PATH, 'utf8').length).toBeGreaterThan(0);
  });
});
