/**
 * F03 — Root command contract (AC-F03-9, PM standing check B-01-01).
 *
 * Runs `pnpm typecheck`, `pnpm lint` and `pnpm format:check` from the repo
 * root and asserts the F03 acceptance evidence: exit 0 and exactly 8
 * `typecheck: Done` lines (6 packages/* + apps/api + apps/web).
 *
 * `pnpm test` and `pnpm build` are evidenced separately (build.test.mjs and the
 * QA report command log) because nesting a full Vitest run inside node:test is
 * not deterministic.
 *
 * Run: node --test --test-concurrency=1 tests/f03/*.test.mjs
 */
import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';
import { pnpm, repoRoot } from './helpers.mjs';

const EXPECTED_TYPECHECK_RUNS = 8;
const PACKAGES = ['agent', 'coach-engine', 'fitness', 'planner', 'shared', 'storage'];

let typecheck;
let lint;
let formatCheck;

describe('F03 root commands (AC-F03-9)', () => {
  before(() => {
    typecheck = pnpm(repoRoot, ['typecheck']);
    lint = pnpm(repoRoot, ['lint']);
    formatCheck = pnpm(repoRoot, ['format:check']);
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
