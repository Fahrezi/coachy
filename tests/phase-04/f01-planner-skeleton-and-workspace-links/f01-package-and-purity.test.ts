/**
 * Phase 04 F01 QA acceptance — package skeleton, purity (AC-F01-6, AC-F01-7,
 * AC-F01-8; REQ-F01-5, REQ-F01-6, REQ-F01-7, REQ-F01-8) and workspace
 * resolution (AC-F01-1; DR-49 B).
 *
 * Purity rules from AGENTS.md / the card: no clock, no randomness, no
 * `eval`/`Function`, no `console.`, no I/O, no `node:` builtin, no `any`
 * unless commented, imports limited to relative modules plus `@coach/shared`,
 * `@coach/fitness` and (in colocated tests only) `vitest`.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, realpathSync } from 'node:fs';
import { join, resolve } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import {
  PLANNER_DIR,
  PLANNER_SRC,
  REPO_ROOT,
  importSpecifiers,
  listFiles,
  readJson,
  readText,
} from './helpers';

const SRC_FILES = ['config.test.ts', 'config.ts', 'index.test.ts', 'index.ts'];

describe('AC-F01-6 — packages/planner/src is the exact flat four-file F01 set', () => {
  it('has no subdirectories and exactly config{,.test}.ts + index{,.test}.ts', () => {
    const entries = readdirSync(PLANNER_SRC, { withFileTypes: true });
    expect(entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name)).toEqual([]);
    expect(readdirSync(PLANNER_SRC).sort()).toEqual(SRC_FILES);
    expect(listFiles(PLANNER_SRC)).toEqual(SRC_FILES);
  });

  it('keeps packages/planner/tsconfig.json unchanged (REQ-F01-8)', () => {
    expect(readJson(join(PLANNER_DIR, 'tsconfig.json'))).toEqual({
      extends: '../../tsconfig.base.json',
      compilerOptions: { noEmit: true },
      include: ['src'],
    });
  });
});

describe('AC-F01-7 — purity scan of packages/planner/src', () => {
  const files = listFiles(PLANNER_SRC);

  it('has no clock, randomness, eval/Function, console, I/O, HTML sink or node builtin', () => {
    expect(files.length).toBeGreaterThanOrEqual(4);
    const forbidden: Array<[RegExp, string]> = [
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

    for (const file of files) {
      const source = readText(join(PLANNER_SRC, file));
      for (const [pattern, label] of forbidden) {
        expect(pattern.test(source), `${file} must not use ${label}`).toBe(false);
      }
    }
  });

  it('only imports relative modules, @coach/shared, @coach/fitness and vitest in tests', () => {
    const allowedExternal = new Set(['@coach/shared', '@coach/fitness']);

    for (const file of files) {
      const source = readText(join(PLANNER_SRC, file));
      for (const specifier of importSpecifiers(source)) {
        if (specifier.startsWith('./') || specifier.startsWith('../')) continue;
        if (/\.test\.ts$/.test(file) && specifier === 'vitest') continue;
        expect(
          allowedExternal.has(specifier),
          `${file} imports disallowed specifier "${specifier}"`,
        ).toBe(true);
      }
    }
  });

  it('never imports zod directly (REQ-F01-1) and never imports another workspace package', () => {
    for (const file of files) {
      const source = readText(join(PLANNER_SRC, file));
      for (const specifier of importSpecifiers(source)) {
        expect(specifier, `${file} must not import zod`).not.toMatch(/^zod(\/|$)/);
        expect(specifier, `${file} must not import dexie`).not.toMatch(/^dexie$/);
        expect(specifier, `${file} must not import hono`).not.toMatch(/^hono$/);
        if (specifier.startsWith('@coach/')) {
          expect(['@coach/shared', '@coach/fitness']).toContain(specifier);
        }
      }
    }
  });

  it('declares no explicit `any` without an explanatory comment', () => {
    for (const file of files) {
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

  it('no module other than config.ts re-declares the frozen limit literals (REQ-F01-4)', () => {
    for (const file of files) {
      if (file === 'config.ts' || file.endsWith('.test.ts')) continue;
      const source = readText(join(PLANNER_SRC, file));
      for (const literal of ['262144', '262_144', 'longestRecentRunKm', 'compressed_plan']) {
        expect(source.includes(literal), `${file} must not re-declare ${literal}`).toBe(false);
      }
    }
  });

  it('no QA test file in this feature is skipped, focused or expected-fail', () => {
    const files = listFiles(import.meta.dirname).filter((name) => /\.test\.ts$/.test(name));
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const source = readText(join(import.meta.dirname, file));
      expect(source, `${file} must not use only/skip/todo`).not.toMatch(
        /\b(?:describe|it|test)\.(?:only|skip|todo)\s*\(|\bx(?:describe|it|test)\s*\(/,
      );
    }
  });
});

describe('AC-F01-8 — no file outside the allowed list changed', () => {
  it('packages/shared/src, packages/fitness/src, apps, tsconfig.base.json and planner tsconfig are clean vs HEAD', () => {
    expect(existsSync(join(REPO_ROOT, '.git')), 'git metadata expected in the repo').toBe(true);
    const result = spawnSync(
      'git',
      [
        'status',
        '--porcelain',
        '--',
        'packages/shared/src',
        'packages/fitness/src',
        'apps',
        'tsconfig.base.json',
        'packages/planner/tsconfig.json',
        'package.json',
        'vitest.config.ts',
        'eslint.config.js',
        'pnpm-workspace.yaml',
      ],
      { cwd: REPO_ROOT, encoding: 'utf8' },
    );
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout.trim(), 'out-of-scope files changed').toBe('');
  });
});

describe('AC-F01-1 / DR-49 B — @coach/planner resolves both workspace packages', () => {
  const probePath = resolve(PLANNER_DIR, 'src', '__qa_resolution_probe__.ts');
  const probeSource = [
    "import { FITNESS_CONFIG } from '@coach/fitness';",
    "import { templateSchema } from '@coach/shared';",
    "import { PLANNER_LIMITS } from './config';",
    '',
    'export const qaResolutionProbe: readonly unknown[] = [',
    '  FITNESS_CONFIG.baselineWindowWeeks,',
    '  templateSchema,',
    '  PLANNER_LIMITS.maxTemplateBytes,',
    '];',
    '',
  ].join('\n');

  const compilerOptions: ts.CompilerOptions = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    strict: true,
    skipLibCheck: true,
    noEmit: true,
  };

  const resolvedPath = (specifier: string): string | undefined => {
    const resolved = ts.resolveModuleName(specifier, probePath, compilerOptions, ts.sys)
      .resolvedModule?.resolvedFileName;
    return resolved ? realpathSync(resolved) : undefined;
  };

  it('resolves @coach/shared through its exports key to packages/shared/src/index.ts', () => {
    expect(resolvedPath('@coach/shared')).toBe(
      realpathSync(join(REPO_ROOT, 'packages/shared/src/index.ts')),
    );
  });

  it('resolves @coach/fitness through its exports key to packages/fitness/src/index.ts', () => {
    expect(resolvedPath('@coach/fitness')).toBe(
      realpathSync(join(REPO_ROOT, 'packages/fitness/src/index.ts')),
    );
  });

  it('typechecks a virtual planner module importing both workspace packages (strict)', () => {
    const virtualFiles: Record<string, string> = { [probePath]: probeSource };
    const host = ts.createCompilerHost(compilerOptions);
    const originalGetSourceFile = host.getSourceFile.bind(host);
    const originalFileExists = host.fileExists.bind(host);
    const originalReadFile = host.readFile.bind(host);

    host.getSourceFile = (fileName, languageVersion, onError, shouldCreate) => {
      const normalized = resolve(fileName);
      if (normalized in virtualFiles) {
        return ts.createSourceFile(fileName, virtualFiles[normalized], languageVersion, true);
      }
      return originalGetSourceFile(fileName, languageVersion, onError, shouldCreate);
    };
    host.fileExists = (fileName) =>
      resolve(fileName) in virtualFiles || originalFileExists(fileName);
    host.readFile = (fileName) => virtualFiles[resolve(fileName)] ?? originalReadFile(fileName);

    const program = ts.createProgram([probePath], compilerOptions, host);
    const diagnostics = ts
      .getPreEmitDiagnostics(program)
      .map((diagnostic) => ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));

    expect(diagnostics).toEqual([]);
  });

  it('the virtual probe never touches production sources on disk', () => {
    const entries = readdirSync(PLANNER_SRC).sort();
    expect(entries).toEqual(SRC_FILES);
  });
});
