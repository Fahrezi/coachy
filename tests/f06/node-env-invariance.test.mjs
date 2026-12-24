/**
 * F06 rework 1 — D-01-F06-1 closure guard (AC-F06-10, REQ-F06-9).
 *
 * `D-01-F06-1`: the F03 colocated page contract
 * (`apps/web/src/routes/pages.test.tsx`) asserted "no page renders a button",
 * which F06 correctly invalidates in dev builds, so `pnpm test` failed from
 * the repo root whenever the ambient shell had `NODE_ENV` unset/development
 * (Vitest resolves `import.meta.env.DEV` from the ambient `NODE_ENV`).
 *
 * The rework makes that file env-independent with `vi.stubEnv('DEV', ...)`.
 * This guard re-runs the page contract in every ambient environment a normal
 * developer or QA shell can have and asserts that:
 *   - the file exits 0 in all four environments,
 *   - all 15 cases run (the 10 page-contract cases — 5 pages x DEV true/false — plus the 5
 *     Phase 07 `/reviews` route cases in the same file) with nothing skipped,
 *   - both `SettingsPage` DEV branches are present (so the buttons guard is
 *     still DEV-aware and was not dropped).
 *
 * `pnpm test` (full suite) in all four environments is evidenced in the QA
 * test report command log; this file pins the specific regression cheaply and
 * deterministically (no network, no clock, no repository writes).
 *
 * Run: node --test tests/f06/*.test.mjs
 */
import assert from 'node:assert/strict';
import process from 'node:process';
import { describe, it } from 'node:test';
import { pnpm, repoRoot } from './helpers.mjs';

const PAGE_CONTRACT_FILE = 'apps/web/src/routes/pages.test.tsx';
const EXPECTED_CASES = 15;

const ENV_CASES = [
  { label: 'NODE_ENV unset', nodeEnv: undefined },
  { label: 'NODE_ENV=development', nodeEnv: 'development' },
  { label: 'NODE_ENV=test', nodeEnv: 'test' },
  { label: 'NODE_ENV=production', nodeEnv: 'production' },
];

/** Run the F03 page contract with an explicit ambient NODE_ENV. */
function runPageContract(nodeEnv) {
  const env = { ...process.env };
  if (nodeEnv === undefined) {
    delete env.NODE_ENV;
  } else {
    env.NODE_ENV = nodeEnv;
  }

  return pnpm(repoRoot, ['exec', 'vitest', 'run', '--reporter=verbose', PAGE_CONTRACT_FILE], {
    env,
  });
}

describe('F06 AC-F06-10 — F03 page contract is NODE_ENV-invariant (D-01-F06-1)', () => {
  for (const { label, nodeEnv } of ENV_CASES) {
    it(`${label}: page contract passes with 15 cases, none skipped`, () => {
      const result = runPageContract(nodeEnv);

      assert.equal(result.status, 0, `${label}: page contract failed\n${result.output}`);
      assert.match(result.output, /Test Files\s+1 passed \(1\)/, result.output);
      assert.match(
        result.output,
        new RegExp(`Tests\\s+${EXPECTED_CASES} passed \\(${EXPECTED_CASES}\\)`),
        result.output,
      );

      // Every case reported as a pass (no skipped/todo markers, no failures).
      const passedMarkers = result.output.match(/✓/g) ?? [];
      assert.equal(passedMarkers.length, EXPECTED_CASES, result.output);
      assert.doesNotMatch(result.output, /↓|skipped|todo|×/, result.output);

      // Both SettingsPage DEV branches must still be asserted: DEV=true keeps the
      // dev-only stub button pinned (exactly one, named `Load demo profile`) and
      // DEV=false keeps the zero-button guard.
      // Phase 09 F01 QA-only re-pin (DR-111 C, pre-authorized placeholder pin,
      // exact): F01 replaces the Settings placeholder with the real screen, so the
      // co-located Settings case is named `...and the real settings sections`
      // (same two DEV branches, same 15 cases, nothing skipped).
      assert.match(
        result.output,
        /SettingsPage renders one h1 and the real settings sections \(DEV=true\)/,
        result.output,
      );
      assert.match(
        result.output,
        /SettingsPage renders one h1 and the real settings sections \(DEV=false\)/,
        result.output,
      );
    });
  }
});
