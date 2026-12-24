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

/**
 * The exact, flat `packages/planner/src` set after the Phase 10 F01 growth
 * (DR-121 D / DR-123 C pre-authorized, exact and additive: 17 -> 19 —
 * `ics{,.test}.ts`). Stays an exact `toEqual` set: no wildcard, no prefix
 * match, no `>=`, no length-only check.
 */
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

/**
 * The nine production modules, pinned as an exact list (DR-53 B2) rather than
 * "whatever happens to be in `src`, minus tests". Phase 10 F01 adds `ics.ts`.
 */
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

/**
 * The ten colocated test files (Phase 10 F01 adds `ics.test.ts`).
 */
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
 * no second `node:` specifier, and no other file is exempt.
 */
const NODE_FS_SEAM_FILE = 'builtin-template.test.ts';
const NODE_FS_SEAM_SPECIFIER = 'node:fs';

function isNodeFsSeam(file: string, specifier: string): boolean {
  return file === NODE_FS_SEAM_FILE && specifier === NODE_FS_SEAM_SPECIFIER;
}

/**
 * The F01 purity table: byte-identical to the F01 version, all 18 patterns,
 * none removed or softened (DR-53 B2).
 */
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

/**
 * Replace string/template literals and comments with a space so the purity
 * table is applied to CODE only.
 *
 * Required by DR-53 B2: F02's card-mandated rejection matrix legitimately
 * contains the *string literals* `eval('1')`, `Function('return 1')()`,
 * `process.exit(1)` in `expression.test.ts` — a raw-text scan of test files
 * would forbid the very payloads AC-F02-4 requires. Single pass with an
 * explicit string state (not a regex) so a literal such as
 * `'1 + 2 // comment'` is not mistaken for a comment. A regex-literal slash
 * that is not `//` or `/*` is passed through unchanged, so the `eval` bite
 * below still lands.
 */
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

/** Labels of every purity pattern the given source still violates. */
function violationLabels(source: string): string[] {
  return FORBIDDEN_TOKENS.filter(([pattern]) => pattern.test(source)).map(([, label]) => label);
}

/**
 * Every static/dynamic import, require and re-export specifier in a TypeScript
 * source, detected from the **TypeScript AST** (DR-54, `D-04-F02-1`).
 *
 * The former raw-text `importSpecifiers()` scan matched `require("fs")` /
 * `import("fs")` inside the string literals AC-F02-4 / AC-F03-5 *require* to
 * exist as rejected payloads. The AST ignores string literals by construction,
 * so this is **stricter**, not weaker: every real `ImportDeclaration`,
 * `ExportDeclaration`, `ImportEqualsDeclaration` external reference and
 * `import()` / `require()` call is still counted (the bite control below proves
 * it), while data is not.
 */
function codeImports(source: string): string[] {
  const file = ts.createSourceFile(
    'f01-import-probe.ts',
    source,
    ts.ScriptTarget.ES2022,
    true,
    ts.ScriptKind.TS,
  );
  const specifiers: string[] = [];

  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      const specifier = node.moduleSpecifier;
      if (specifier !== undefined && ts.isStringLiteral(specifier)) specifiers.push(specifier.text);
    } else if (ts.isImportEqualsDeclaration(node)) {
      const reference = node.moduleReference;
      if (
        ts.isExternalModuleReference(reference) &&
        reference.expression !== undefined &&
        ts.isStringLiteral(reference.expression)
      ) {
        specifiers.push(reference.expression.text);
      }
    } else if (ts.isCallExpression(node)) {
      const isDynamicImport = node.expression.kind === ts.SyntaxKind.ImportKeyword;
      const isRequire = ts.isIdentifier(node.expression) && node.expression.text === 'require';
      const first = node.arguments[0];
      if ((isDynamicImport || isRequire) && first !== undefined && ts.isStringLiteral(first)) {
        specifiers.push(first.text);
      }
    }
    ts.forEachChild(node, visit);
  };

  visit(file);
  return specifiers;
}

describe('AC-F01-6 — packages/planner/src is the exact flat nineteen-file Phase 04 + Phase 10 F01 set', () => {
  it('has no subdirectories and exactly the nineteen F06 + F01 files', () => {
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

  it('pins the nine production modules and the ten colocated tests exactly', () => {
    expect([...PRODUCTION_MODULES, ...COLOCATED_TEST_FILES].sort()).toEqual(SRC_FILES);
    expect(PRODUCTION_MODULES.some((file) => file.endsWith('.test.ts'))).toBe(false);
    expect(COLOCATED_TEST_FILES.every((file) => file.endsWith('.test.ts'))).toBe(true);
    // The two exact lists together are the exact on-disk set (no extra module
    // could dodge the scan by being unlisted).
    expect(listFiles(PLANNER_SRC)).toEqual([...PRODUCTION_MODULES, ...COLOCATED_TEST_FILES].sort());
  });

  it('the nine production modules have no clock, randomness, eval/Function, console, I/O, HTML sink or node builtin', () => {
    for (const file of PRODUCTION_MODULES) {
      const source = readText(join(PLANNER_SRC, file));
      for (const [pattern, label] of FORBIDDEN_TOKENS) {
        expect(pattern.test(source), `${file} must not use ${label}`).toBe(false);
      }
    }
  });

  it('the colocated tests pass the same table once literals and comments are stripped (DR-53 B2)', () => {
    for (const file of COLOCATED_TEST_FILES) {
      const stripped = stripLiteralsAndComments(readText(join(PLANNER_SRC, file)));
      expect(
        violationLabels(stripped),
        `${file} must not use the forbidden tokens as CODE`,
      ).toEqual([]);
    }
  });

  it('the stripped scan still bites on planted code (bite control)', () => {
    // AC-F02-4 requires the hostile payloads to exist as literals; the
    // stripped scan must not be a no-op. Written as CODE it still fails.
    const plantedCode = stripLiteralsAndComments("const x = eval('1');");
    expect(violationLabels(plantedCode)).toContain('eval');

    for (const [label, payload] of [
      ['new Function', "const f = new Function('return 1');"],
      ['console.', 'console.log(1);'],
      ['process.', 'process.exit(1);'],
      ['Math.random', 'const n = Math.random();'],
      ['Date.now', 'const t = Date.now();'],
      ['fetch(', "fetch('https://example.test');"],
    ] as ReadonlyArray<readonly [string, string]>) {
      expect(violationLabels(stripLiteralsAndComments(payload)), label).toContain(label);
    }

    // The 18th pattern (`from ['"]node:`) necessarily matches the CONTENT of a
    // module specifier, i.e. a string literal. It therefore bites on the RAW
    // text, which is exactly how the five production modules are scanned; on
    // stripped test text a bare `node:` can only appear as an identifier.
    expect(violationLabels("import fs from 'node:fs';")).toContain('node: import');
    expect(violationLabels(stripLiteralsAndComments("import fs from 'node:fs';"))).toEqual([]);
    expect(
      violationLabels(stripLiteralsAndComments('const s = "import fs from \'node:fs\';";')),
    ).toEqual([]);

    // The same payloads as STRING literals are data, not code, and are clean.
    expect(violationLabels(stripLiteralsAndComments('const s = "eval(\'1\')";'))).toEqual([]);
    expect(
      violationLabels(stripLiteralsAndComments('const s = \'Function("return 1")()\';')),
    ).toEqual([]);
    // Comment stripping and string-first ordering both hold.
    expect(violationLabels(stripLiteralsAndComments("// eval('1')\nconst a = 1;"))).toEqual([]);
    expect(
      violationLabels(stripLiteralsAndComments("const a = '1 // 2'; /* console.log */")),
    ).toEqual([]);
  });

  it('only imports relative modules, @coach/shared, @coach/fitness and vitest in tests', () => {
    const allowedExternal = new Set(['@coach/shared', '@coach/fitness']);

    // DR-60 A (2): the one allowance is positive-pinned — the seam file must
    // really import exactly `node:fs`, so the exemption cannot go unused.
    const seamImports = codeImports(readText(join(PLANNER_SRC, NODE_FS_SEAM_FILE)));
    expect(seamImports).toContain(NODE_FS_SEAM_SPECIFIER);
    expect(seamImports.filter((specifier) => specifier.startsWith('node:'))).toEqual([
      NODE_FS_SEAM_SPECIFIER,
    ]);

    for (const file of files) {
      const source = readText(join(PLANNER_SRC, file));
      for (const specifier of codeImports(source)) {
        if (specifier.startsWith('./') || specifier.startsWith('../')) continue;
        if (/\.test\.ts$/.test(file) && specifier === 'vitest') continue;
        if (isNodeFsSeam(file, specifier)) continue;
        expect(
          allowedExternal.has(specifier),
          `${file} imports disallowed specifier "${specifier}"`,
        ).toBe(true);
      }
    }
  });

  it('the AST import scan is stricter than raw text: real specifiers bite, literals do not (DR-54)', () => {
    // A real import written as CODE is still caught in every form.
    expect(codeImports("import fs from 'fs';")).toContain('fs');
    expect(codeImports("import 'fs';")).toContain('fs');
    expect(codeImports("export * from 'node:fs';")).toContain('node:fs');
    expect(codeImports("const fs = require('fs');")).toContain('fs');
    expect(codeImports("const mod = await import('fs');")).toContain('fs');
    // The hostile payloads AC-F02-4 / AC-F03-5 require to exist as data are
    // not import declarations, so they no longer false-positive.
    expect(codeImports('const s = \'require("fs")\';')).toEqual([]);
    expect(codeImports('const s = "import(\'fs\')";')).toEqual([]);
    expect(codeImports("// import fs from 'fs';")).toEqual([]);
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
    // DR-53 B3: `longestRecentRunKm` is a VOCABULARY token, not a limit, so it
    // is no longer scanned here (expression.ts legitimately mirrors the four
    // variable names because REQ-F02-7 forbids imports). The mirror is pinned
    // behaviourally against PLANNER_LIMITS in the F02 suite
    // (`f02-mirror-equality.test.ts`) instead. The three limit literals stay
    // exactly as F01 pinned them.
    //
    // F04 scoping (F04 card Interface Contract + DR-55 C(1)-(4), dev report
    // Known Gaps 1): `generate-plan.ts` must declare the contracted
    // `PlanWarningCode = 'compressed_plan' | ...` union and look the code's
    // fixed message up, so `compressed_plan` is allowed in exactly those four
    // warning-code positions and nowhere else in the module. The two byte/char
    // limit literals stay forbidden everywhere outside config.ts, and every
    // other module still forbids all three literals.
    const GENERATE_PLAN_LITERAL_LINES: ReadonlyArray<readonly [RegExp, string]> = [
      [
        /^\s*'compressed_plan' \| 'stale_fitness' \| 'long_run_share_above_limit' \| 'volume_ramp_unreachable';$/,
        'PlanWarningCode union',
      ],
      [/^\s*compressed_plan:$/, 'WARNING_MESSAGES key'],
      [/^\s*code: 'compressed_plan',$/, 'code literal'],
      [/^\s*message: WARNING_MESSAGES\.compressed_plan,$/, 'message lookup'],
    ];

    for (const file of files) {
      if (file === 'config.ts' || file.endsWith('.test.ts')) continue;
      const source = readText(join(PLANNER_SRC, file));
      for (const literal of ['262144', '262_144']) {
        expect(source.includes(literal), `${file} must not re-declare ${literal}`).toBe(false);
      }
      if (file !== 'generate-plan.ts') {
        expect(
          source.includes('compressed_plan'),
          `${file} must not re-declare compressed_plan`,
        ).toBe(false);
        continue;
      }
      const lines = source.split('\n').filter((line) => line.includes('compressed_plan'));
      expect(lines.length, 'generate-plan.ts compressed_plan occurrence count').toBe(4);
      for (const line of lines) {
        expect(
          GENERATE_PLAN_LITERAL_LINES.some(([pattern]) => pattern.test(line)),
          `generate-plan.ts re-declares compressed_plan outside the warning-code contract: ${line.trim()}`,
        ).toBe(true);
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
        // Phase 10 F01 (DR-121 D / DR-123 C): root `package.json` is an F01
        // allowed file (devDependencies + `ical.js` only), so it is excluded
        // from this clean-vs-HEAD arm and pinned exactly by `tests/f01` and
        // `tests/phase-10/f01-ics-builder/f01-deps-pins.test.mjs`.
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
