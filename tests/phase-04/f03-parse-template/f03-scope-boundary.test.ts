/**
 * Phase 04 F03 QA acceptance — scope boundary (card §"Allowed Files",
 * REQ-F03-8): `packages/planner/src` is the exact flat ten-file set, the
 * planner manifest is unchanged (no new dependency, no `zod`), and no
 * production file outside the F03 allowed list changed.
 *
 * Read-only git queries (no commits, no writes).
 */
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { PLANNER_DIR, PLANNER_SRC, REPO_ROOT, listFiles, readText } from './helpers';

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

const ALLOWED_PRODUCTION_PATHS = new Set([
  'packages/planner/src/index.ts',
  'packages/planner/src/index.test.ts',
  'packages/planner/src/parse-template.ts',
  'packages/planner/src/parse-template.test.ts',
  'packages/planner/src/generate-plan.ts',
  'packages/planner/src/generate-plan.test.ts',
  // F06 card "Allowed Files" / Scope In (DR-55 (2)-(3)).
  'packages/planner/src/diff.ts',
  'packages/planner/src/diff.test.ts',
  'packages/planner/src/rebaseline.ts',
  'packages/planner/src/rebaseline.test.ts',
  // F05 card Scope In (DR-60 A item 3 / DR-55 (2)-(3)): the colocated template
  // test and the two shipped data files are this feature's own deliverables.
  'packages/planner/src/builtin-template.test.ts',
  'templates/marathon-2day-v1.json',
  'templates/marathon-2day-v1.csv',
  // Phase 10 F01 (DR-123 C pre-authorized, exact and additive): the planner's
  // `ics{,.test}.ts` and the root `package.json` / `pnpm-lock.yaml` `ical.js`
  // test-only devDependency are the F01 allowed files.
  'packages/planner/src/ics.ts',
  'packages/planner/src/ics.test.ts',
  'package.json',
  'pnpm-lock.yaml',
]);

const WATCHED_PREFIXES = [
  'apps/',
  'packages/',
  'templates/',
  'scripts/',
  'db/',
  'package.json',
  'pnpm-lock.yaml',
  'pnpm-workspace.yaml',
  'tsconfig.base.json',
  'eslint.config.js',
  'vitest.config.ts',
];

describe('scope — packages/planner/src is the exact flat nineteen-file F06 + F01 set', () => {
  it('has no subdirectories and exactly the nineteen files', () => {
    const entries = readdirSync(PLANNER_SRC, { withFileTypes: true });
    expect(entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name)).toEqual([]);
    expect(entries.map((entry) => entry.name).sort()).toEqual(SRC_FILES);
    expect(listFiles(PLANNER_SRC)).toEqual(SRC_FILES);
  });

  it('packages/planner contains only manifest, tsconfig, src and node_modules', () => {
    expect(readdirSync(PLANNER_DIR).sort()).toEqual([
      'node_modules',
      'package.json',
      'src',
      'tsconfig.json',
    ]);
  });

  it('the dev report exists and documents the F03 deliverables, gaps and safety flags', () => {
    const report = readText(
      join(REPO_ROOT, 'docs/reports/phase-04/features/F03-parse-template-dev-report.md'),
    );
    expect(report).toMatch(/parse-template\.ts/);
    expect(report).toMatch(/Assumptions/);
    expect(report).toMatch(/Known Gaps/);
    expect(report).toMatch(/Safety-Critical/);
  });
});

describe('scope — no production file outside the card allowed list changed', () => {
  function runGit(args: string[]): string[] {
    const result = spawnSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8', timeout: 60_000 });
    if (result.status !== 0) throw new Error(`git ${args.join(' ')} failed: ${result.stderr}`);
    return result.stdout
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
  }

  it('changed and untracked paths under watched production roots stay inside the allowed list', () => {
    const changed = [
      ...new Set([
        ...runGit(['diff', '--name-only', 'HEAD']),
        ...runGit(['ls-files', '--others', '--exclude-standard']),
      ]),
    ]
      .filter((path) =>
        WATCHED_PREFIXES.some((prefix) => path === prefix || path.startsWith(prefix)),
      )
      // QA-owned files are out of the developer's Allowed Files and covered by
      // their own suites (DR-55 authorizes the phase-04 pin edits).
      .filter((path) => !path.startsWith('tests/'));

    const outside = changed.filter((path) => !ALLOWED_PRODUCTION_PATHS.has(path));
    expect(outside, `unexpected production changes: ${outside.join(', ')}`).toEqual([]);
  });

  it('the planner manifest keeps its F01 contract (no new dependency, no zod)', () => {
    const manifest = JSON.parse(readText(join(PLANNER_DIR, 'package.json'))) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
      peerDependencies?: Record<string, string>;
    };
    expect(manifest.dependencies).toEqual({
      '@coach/shared': 'workspace:*',
      '@coach/fitness': 'workspace:*',
    });
    expect(manifest.devDependencies).toBeUndefined();
    expect(manifest.peerDependencies).toBeUndefined();
  });

  it('no production module outside the F03 scope declares the parse-template contract', () => {
    // Only `parse-template.ts` may define `parseTemplate` — the barrel re-exports it.
    for (const file of SRC_FILES.filter((name) => !name.endsWith('.test.ts'))) {
      if (file === 'parse-template.ts' || file === 'index.ts') continue;
      const source = readText(join(PLANNER_SRC, file));
      expect(source, file).not.toMatch(/function\s+parseTemplate\b/);
      expect(source, file).not.toMatch(/class\s+TemplateValidationError\b/);
    }
  });
});
