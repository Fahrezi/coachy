/**
 * F04 — "status is derived, never stored" and the derived-on-read wiring (REQ-F04-8;
 * AC-F04-8, AC-F04-11).
 *
 * The card is explicit: a session status is derived on every read (DR-75 item 4), so a `plans`
 * write, a persisted `status` field or a status assignment onto a session would be a defect and
 * not a design choice. None of that is observable from a single render, so it is pinned here on
 * the shipped source, with the Phase 2 schema included: the plan record has no status field to
 * store a status in.
 *
 * Comments are stripped before scanning, so documentation may name a forbidden API.
 *
 * Run: node --test --test-concurrency=1 tests/phase-06/f04-manual-entry-matching/*.test.mjs
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');
const webSrc = path.join(repoRoot, 'apps', 'web', 'src');
const sharedSrc = path.join(repoRoot, 'packages', 'shared', 'src');

/** The modules the status could be stored or computed in. */
const SCANNED_MODULES = [
  'import/match.ts',
  'import/ManualEntryForm.tsx',
  'import/MatchSummary.tsx',
  'import/ImportPanel.tsx',
  'import/activityStore.ts',
  'routes/PlanPage.tsx',
  // Phase 09 F04 QA-only re-pin (DR-111 C, exact and additive): the F04 Plan body
  // and its record loader are scanned for a stored status too.
  'dashboard/PlanView.tsx',
  'dashboard/records.ts',
];

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
}

function strippedSource(relativePath, base = webSrc) {
  return stripComments(readFileSync(path.join(base, relativePath), 'utf8'));
}

/** Every production `.ts`/`.tsx` module under `apps/web/src`, repository-relative. */
function productionModules(dir = webSrc, prefix = '') {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const relativePath = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory()) {
      return productionModules(path.join(dir, entry.name), relativePath);
    }

    const isProductionSource = /\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name);
    return isProductionSource ? [relativePath] : [];
  });
}

describe('REQ-F04-8 — nothing writes the plans collection', () => {
  it('keeps every apps/web module free of a plans write', () => {
    const writePattern = /write\s*\(\s*['"]plans['"]/;
    const offenders = productionModules().filter((module) =>
      writePattern.test(strippedSource(module)),
    );

    assert.deepEqual(offenders, [], 'a plans write would persist a derived status (REQ-F04-8)');

    // Reading plans is the sanctioned path, and it is what the app open uses.
    assert.match(strippedSource('import/activityStore.ts'), /list\s*\(\s*['"]plans['"]/);

    // Bite control: the detector really fires on the token it forbids.
    assert.match("await adapter.write('plans', plan)", writePattern);
    assert.doesNotMatch("await adapter.list('plans')", writePattern);
  });
});

describe('REQ-F04-8 — no status is ever assigned to a plan or a session', () => {
  it('holds no status assignment in the F04 modules, the panel or the page', () => {
    const patterns = [
      [/session\.status\s*=[^=]/, 'session.status ='],
      [/plan\.status\s*=[^=]/, 'plan.status ='],
      [/\.sessions\s*=\s*/, 'sessions ='],
      [/\.status\s*=\s*['"]/, '<x>.status = "<status>"'],
    ];

    for (const module of SCANNED_MODULES) {
      const source = strippedSource(module);
      for (const [pattern, label] of patterns) {
        assert.equal(
          pattern.test(source),
          false,
          `apps/web/src/${module} must not contain an assignment like ${label}`,
        );
      }
    }

    // Bite control.
    assert.equal(patterns[0][0].test("week.sessions[0].session.status = 'done';"), true);
  });

  it('has no status field in the Phase 2 plan schema to store one in', () => {
    const planSchema = strippedSource(path.join('domain', 'plan.ts'), sharedSrc);

    assert.equal(
      /status\s*:/.test(planSchema),
      false,
      'the plan schema must not gain a status field in Phase 6',
    );
    // The four statuses only exist as a derived verdict in the matcher.
    assert.match(strippedSource('import/match.ts'), /SessionStatus/);
  });
});

describe('REQ-F04-8 — the page recomputes the statuses on every read', () => {
  it('loads plans and activities on mount and derives `today` from the injected clock', () => {
    const page = strippedSource('routes/PlanPage.tsx');

    // Phase 09 F04 QA-only re-pin (DR-111 C, exact and stricter): PlanPage no
    // longer uses `MatchSummary`; the status word is rendered by `dashboard/PlanView`
    // from the one translation file, so the read pin follows it there.
    for (const symbol of ['useEffect', 'matchActivities', 'deriveLocalDate']) {
      assert.match(page, new RegExp(`\\b${symbol}\\b`), `PlanPage must use ${symbol}`);
    }
    assert.match(
      strippedSource('dashboard/PlanView.tsx'),
      /TEXT\.plan\.statuses\[status\]/,
      'PlanView must render the derived status word from UI_TRANSLATION_EN.plan.statuses',
    );

    // The clock and the zone are injected (DR-74 §C): no runtime clock read on the page.
    for (const token of ['Date.now(', 'new Date(', 'performance.now(', 'Math.random(']) {
      assert.equal(page.includes(token), false, `PlanPage must not read "${token}"`);
    }

    // A save re-reads and recomputes rather than patching a status in place.
    assert.match(page, /listActivities|load|refresh/i, 'PlanPage must re-read after a save');
  });
});
