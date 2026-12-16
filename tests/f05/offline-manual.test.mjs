/**
 * F05 — Manual offline check is recorded (AC-F05-11, plan.md §Risks).
 *
 * Phase 1 has no browser harness (DR-07), so the offline app-shell check is an
 * owner action. This suite proves the action exists with the steps the card
 * requires and that QA did not silently treat it as automated coverage.
 *
 * Run: node --test tests/f05/*.test.mjs
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, it } from 'node:test';
import { readText, repoRoot } from './helpers.mjs';

const ownerActions = readText(path.join(repoRoot, 'docs/reports/owner-actions.md'));

describe('AC-F05-11 manual offline check (owner action, not automated)', () => {
  it('owner-actions.md records the offline app-shell action for Phase 1', () => {
    const row = ownerActions
      .split('\n')
      .find((line) => /^\| OA-03 \|/.test(line) && /offline/i.test(line));
    assert.ok(row, 'owner-actions.md must record OA-03 for the offline app shell');
    assert.match(row, /preview/i, 'OA-03 must use the production preview server');
    assert.match(row, /Offline/i, 'OA-03 must instruct switching devtools to Offline');
    assert.match(
      row,
      /API: unreachable|unreachable/i,
      'OA-03 must state the expected Home error state',
    );
    assert.match(row, /pending/i, 'OA-03 must stay pending until the owner runs it');
  });

  it('the phase plan keeps the offline check out of automated scope for Phase 1', () => {
    const plan = readText(path.join(repoRoot, 'docs/reports/phase-01/plan.md'));
    assert.match(plan, /Offline verification is manual|no automated browser/i);
  });
});
