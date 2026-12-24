/**
 * Phase 04 F02 QA acceptance — scope boundary (AC-F02-8).
 *
 * Written from the feature card: the exact flat planner `src` set (extended
 * 8 -> 10 by F03 under DR-55) and no production file outside the cards' Allowed
 * Files changed. Read-only git queries (no commits, no writes).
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
  'packages/planner/src/expression.ts',
  'packages/planner/src/expression.test.ts',
  'packages/planner/src/pace-token.ts',
  'packages/planner/src/pace-token.test.ts',
  'packages/planner/src/parse-template.ts',
  'packages/planner/src/parse-template.test.ts',
  'packages/planner/src/generate-plan.ts',
  'packages/planner/src/generate-plan.test.ts',
  // F06 card "Allowed Files" / Scope In (DR-55 (2)-(3)): the two new modules and
  // their colocated tests are this feature's own deliverables.
  'packages/planner/src/diff.ts',
  'packages/planner/src/diff.test.ts',
  'packages/planner/src/rebaseline.ts',
  'packages/planner/src/rebaseline.test.ts',
  // F05 card Scope In (DR-60 A item 3 / DR-55 (2)-(3)): the colocated template
  // test and the two shipped data files are this feature's own deliverables.
  'packages/planner/src/builtin-template.test.ts',
  'templates/marathon-2day-v1.json',
  'templates/marathon-2day-v1.csv',
  'docs/reports/phase-04/features/F02-pace-tokens-and-expressions-dev-report.md',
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

/**
 * PM-owned documents are deliberately NOT in the watched set: PM edits
 * `plan.md`, `state.md`, the F02 card and `decisions.md` in the same working
 * tree as the developer's implementation (DR-53 A/D amends the card and the
 * plan during gate-prep), so a `git diff HEAD` arm over them would measure the
 * PM's own authorship, not the developer's scope. The developer deliverable is
 * still pinned positively by the dev-report test above and by
 * `ALLOWED_PRODUCTION_PATHS` over the production roots.
 */

describe('AC-F02-8 — packages/planner/src is the exact flat 19-file Phase 04 + Phase 10 F01 set (DR-55 / DR-123 C)', () => {
  it('has no subdirectories and exactly the nineteen files', () => {
    const entries = readdirSync(PLANNER_SRC, { withFileTypes: true });
    expect(entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name)).toEqual([]);
    expect(entries.map((entry) => entry.name).sort()).toEqual(SRC_FILES);
  });

  it('packages/planner contains only manifest, tsconfig, src and node_modules', () => {
    const entries = readdirSync(PLANNER_DIR).sort();
    expect(entries).toEqual(['node_modules', 'package.json', 'src', 'tsconfig.json']);
  });

  it('the dev report exists and documents the F02 deliverables', () => {
    const report = readText(
      join(
        REPO_ROOT,
        'docs/reports/phase-04/features/F02-pace-tokens-and-expressions-dev-report.md',
      ),
    );
    expect(report).toMatch(/pace-token\.ts/);
    expect(report).toMatch(/expression\.ts/);
    expect(report).toMatch(/Assumptions/);
    expect(report).toMatch(/Known Gaps/);
  });
});

describe('AC-F02-8 — no production file outside the card Allowed Files changed', () => {
  function runGit(args: string[]): string[] {
    const result = spawnSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8', timeout: 60_000 });
    if (result.status !== 0) {
      throw new Error(`git ${args.join(' ')} failed: ${result.stderr}`);
    }
    return result.stdout
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
  }

  it('changed and untracked paths under watched production roots stay inside the allowed list', () => {
    const modified = runGit(['diff', '--name-only', 'HEAD']);
    const untracked = runGit(['ls-files', '--others', '--exclude-standard']);
    const changed = [...new Set([...modified, ...untracked])]
      .filter((path) =>
        WATCHED_PREFIXES.some((prefix) => path === prefix || path.startsWith(prefix)),
      )
      // QA-owned files are outside the developer Allowed Files; scope this arm
      // to production surfaces only (tests/** is covered by its own suites).
      .filter((path) => !path.startsWith('tests/'));

    const outside = changed.filter((path) => !ALLOWED_PRODUCTION_PATHS.has(path));
    expect(outside, `unexpected production changes: ${outside.join(', ')}`).toEqual([]);
  });

  it('the planner manifest keeps its F01 contract (no new dependency)', () => {
    const manifest = JSON.parse(readText(join(PLANNER_DIR, 'package.json'))) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    expect(manifest.dependencies).toEqual({
      '@coach/shared': 'workspace:*',
      '@coach/fitness': 'workspace:*',
    });
    expect(manifest.devDependencies).toBeUndefined();
  });

  it('packages/planner/src stays flat (no nested files)', () => {
    expect(listFiles(PLANNER_SRC)).toEqual(SRC_FILES);
  });
});
