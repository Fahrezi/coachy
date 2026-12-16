/**
 * F07 — Root command contract (AC-F07-8, PM standing check B-01-01).
 *
 * Runs `pnpm lint`, `pnpm typecheck` and `pnpm format:check` from the repo
 * root and asserts exit 0 plus exactly 8 `typecheck: Done` lines (6 packages/*
 * + apps/api + apps/web).
 *
 * `pnpm test` (all four NODE_ENV values) and `pnpm build` are evidenced in the
 * F07 QA report command log and existing F03/F05/F06 build tests; keeping them
 * out of this node:test process avoids nested Vitest runs.
 *
 * Run: node --test tests/f07/*.test.mjs
 */
import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';

import { REPO_ROOT, pnpm } from './helpers.mjs';

const EXPECTED_TYPECHECK_RUNS = 8;
const PACKAGES = ['agent', 'coach-engine', 'fitness', 'planner', 'shared', 'storage'];

let typecheck;
let lint;
let formatCheck;

describe('F07 root commands (AC-F07-8)', () => {
  before(() => {
    typecheck = pnpm(REPO_ROOT, ['typecheck']);
    lint = pnpm(REPO_ROOT, ['lint']);
    formatCheck = pnpm(REPO_ROOT, ['format:check']);
  });

  it('pnpm typecheck exits 0 and prints 8 Done lines (6 packages + apps/api + apps/web)', () => {
    assert.equal(typecheck.status, 0, typecheck.output);
    const doneLines = typecheck.output.match(/typecheck: Done/g) ?? [];
    assert.equal(
      doneLines.length,
      EXPECTED_TYPECHECK_RUNS,
      `expected ${EXPECTED_TYPECHECK_RUNS} typecheck Done lines, got ${doneLines.length}:\n${typecheck.output}`,
    );
    for (const name of PACKAGES) {
      assert.match(typecheck.output, new RegExp(`packages/${name} typecheck: Done`));
    }
    assert.match(typecheck.output, /apps\/api typecheck: Done/);
    assert.match(typecheck.output, /apps\/web typecheck: Done/);
  });

  it('pnpm lint exits 0 from the repo root', () => {
    assert.equal(lint.status, 0, lint.output);
  });

  it('pnpm format:check exits 0 and reports Prettier code style', () => {
    assert.equal(formatCheck.status, 0, formatCheck.output);
    assert.match(formatCheck.output, /All matched files use Prettier code style/);
  });
});
