/**
 * F04 — source pins for manual entry, matching and backfill (REQ-F04-4..10; AC-F04-9,
 * AC-F04-11, AC-F04-12).
 *
 * These are static, positive pins on the shipped source. The behaviours behind them are covered
 * by the `*.acceptance.test.ts(x)` suites; what those suites cannot see is a route that gained a
 * link, a second `new Worker(` call site, or a module that quietly grew a network or HTML sink.
 *
 * What is pinned, and why:
 * - the contracted modules exist and export the contracted names and constants (card
 *   §Interface Contract: `DONE_RATIO 0.7`, `PARTIAL_RATIO 0.3`, `matchActivities`,
 *   `resolvePlannedSessionId`, `ManualEntryForm`, `MatchSummary`);
 * - `PlanPage` still renders one `h1` reading `Plan`, no `<a>`, and wires the derived read
 *   (`matchActivities` + `deriveLocalDate` + `MatchSummary`) rather than a stored status;
 * - the route table and the nav carry only the contracted entries (DR-75 item 10: no
 *   import/upload/manual route; Phase 09 F01 re-pin: the 7 primary nav links);
 * - the F04 modules hold no network, HTML-injection, console, browser-storage or second hashing
 *   sink (AC-F04-12, AGENTS);
 * - `new Worker(` stays a single call site in `import/workerClient.ts` (DR-74 §B).
 *
 * Comments are stripped before scanning, so documentation may name a forbidden API.
 *
 * Run: node --test --test-concurrency=1 tests/phase-06/f04-manual-entry-matching/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');
const webSrc = path.join(repoRoot, 'apps', 'web', 'src');

/** The modules this feature owns (card §Allowed Files). */
const F04_MODULES = ['import/match.ts', 'import/ManualEntryForm.tsx', 'import/MatchSummary.tsx'];

/** Every module scanned for sinks, including the shared save call and the page that mounts it. */
const SCANNED_MODULES = [...F04_MODULES, 'import/ImportPanel.tsx', 'routes/PlanPage.tsx'];

/** Remove `/* *\/` and `//` comments so a pin can never match documentation. */
function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
}

function readSource(relativePath) {
  return readFileSync(path.join(webSrc, relativePath), 'utf8');
}

function strippedSource(relativePath) {
  return stripComments(readSource(relativePath));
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

describe('REQ-F04-4/5/7 — the contracted modules exist and export the contract', () => {
  it('ships match.ts, ManualEntryForm.tsx and MatchSummary.tsx with the card names', () => {
    for (const module of F04_MODULES) {
      assert.equal(existsSync(path.join(webSrc, module)), true, `missing apps/web/src/${module}`);
    }

    const match = strippedSource('import/match.ts');
    for (const pattern of [
      /export\s+const\s+DONE_RATIO\s*=\s*0\.7/,
      /export\s+const\s+PARTIAL_RATIO\s*=\s*0\.3/,
      /export\s+function\s+matchActivities\s*\(/,
      /export\s+function\s+resolvePlannedSessionId\s*\(/,
      /export\s+type\s+SessionStatus\b/,
      /export\s+interface\s+SessionMatch\b/,
    ]) {
      assert.match(
        match,
        pattern,
        `match.ts must declare ${String(pattern)} (card §Interface Contract)`,
      );
    }
    // A status is a derived verdict, so it must never be written back onto a session or plan.
    assert.equal(/session\.status\s*=/.test(match), false, 'match.ts must not assign a status');
    assert.equal(/plan\.status\s*=/.test(match), false, 'match.ts must not assign a status');

    const form = strippedSource('import/ManualEntryForm.tsx');
    assert.match(form, /export\s+function\s+ManualEntryForm\s*\(/);
    assert.match(form, /export\s+interface\s+ManualEntryFormProps\b/);

    const summary = strippedSource('import/MatchSummary.tsx');
    assert.match(summary, /export\s+function\s+MatchSummary\s*\(/);
    assert.match(summary, /export\s+interface\s+MatchSummaryProps\b/);

    // Bite control: the detectors really fire on the tokens they pin.
    assert.match('export const DONE_RATIO = 0.7;', /export\s+const\s+DONE_RATIO\s*=\s*0\.7/);
    assert.doesNotMatch('export const DONE_RATIO = 0.6;', /export\s+const\s+DONE_RATIO\s*=\s*0\.7/);
  });

  it('wires the derived read on PlanPage: matchActivities, deriveLocalDate, translated status words', () => {
    const page = strippedSource('routes/PlanPage.tsx');

    // Phase 09 F04 QA-only re-pin (DR-111 C, exact and stricter): PlanPage no
    // longer imports `MatchSummary`; the session status word is now rendered by
    // `dashboard/PlanView` from the one translation file (`plan.statuses`), so the
    // pin follows the status word to its new single source and keeps every other
    // wired symbol exact.
    for (const symbol of ['matchActivities', 'deriveLocalDate', 'listActivities', 'listPlans']) {
      assert.match(page, new RegExp(`\\b${symbol}\\b`), `PlanPage must use ${symbol} (REQ-F04-8)`);
    }

    const planView = strippedSource('dashboard/PlanView.tsx');
    assert.match(
      planView,
      /TEXT\.plan\.statuses\[status\]/,
      'PlanView must render the session status word from UI_TRANSLATION_EN.plan.statuses',
    );
    const translation = strippedSource('ui/translation.ts');
    for (const word of ['Done', 'Partial', 'Missed', 'Planned']) {
      assert.match(
        translation,
        new RegExp(`\\b${word}\\b`),
        `the status word "${word}" must come from ui/translation.ts`,
      );
    }

    // REQ-F04-1: the manual form is mounted on the `/plan` tree. Which of the two allowed
    // modules renders it is the UI's choice, so either mount point satisfies the card.
    const mountPoints = ['routes/PlanPage.tsx', 'import/ImportPanel.tsx'].filter((module) =>
      /\bManualEntryForm\b/.test(strippedSource(module)),
    );
    assert.ok(
      mountPoints.length >= 1,
      'the manual entry form must be mounted on the /plan tree (PlanPage or ImportPanel)',
    );
  });
});

describe('AC-F04-11 / DR-75 item 10 — the /plan page and the route tree are unchanged', () => {
  it('keeps one <h1> reading Plan and renders no link', () => {
    const page = readSource('routes/PlanPage.tsx');

    assert.equal((page.match(/<h1\b/g) ?? []).length, 1, 'PlanPage must render exactly one <h1>');
    // Phase 09 F04 QA-only re-pin (DR-111 C, exact and stricter): the h1 reads its
    // label from the translation file (`nav.plan` = "Plan"); the route file still
    // renders no link (the F04 links live in the Plan dashboard body).
    assert.match(
      page,
      /\{UI_TRANSLATION_EN\.nav\.plan\}/,
      'the <h1> must read "Plan" from the translation file',
    );
    assert.equal((page.match(/<a\b/g) ?? []).length, 0, 'PlanPage must render no <a> element');
    assert.equal(page.includes('href='), false, 'PlanPage must add no link target');
  });

  it('adds no import/activity route and keeps exactly the seven nav entries', () => {
    const app = strippedSource('App.tsx');
    const routePaths = [...app.matchAll(/<Route[^>]*path=["']([^"']+)["']/g)].map(
      (match) => match[1],
    );

    // Phase 09 F01 re-pin (DR-110 D / DR-111 C, QA-owned, exact and stricter):
    // the route tree gains the contracted Phase 09 routes, including the one
    // `/activity/:activityId` path parameter. No import/upload/manual route is
    // added and the nav is exactly the seven primary links.
    assert.deepEqual(routePaths, [
      '/',
      '/plan',
      '/activity/:activityId',
      '/trends',
      '/advice',
      '/strength',
      '/fitness',
      '/settings',
      '/onboarding',
      '/reviews',
      '*',
    ]);
    assert.equal(
      routePaths.filter((routePath) => /^\/activity\//.test(routePath)).length,
      1,
      'only the contracted /activity/:activityId route may carry the activity path',
    );
    for (const routePath of routePaths) {
      assert.equal(
        /import|upload|manual/i.test(routePath),
        false,
        `a new route "${routePath}" is out of scope (DR-75 item 10)`,
      );
    }

    const shell = strippedSource('components/AppShell.tsx');
    const navTargets = [...shell.matchAll(/to:\s*['"]([^'"]+)['"]/g)].map((match) => match[1]);
    assert.deepEqual(
      navTargets,
      ['/', '/plan', '/trends', '/advice', '/strength', '/fitness', '/settings'],
      'nav entries',
    );
  });
});

describe('AC-F04-12 — no network, HTML, console or browser-storage sink', () => {
  it('keeps every F04 module free of network, HTML-injection, logging and storage APIs', () => {
    const forbidden = [
      ['fetch(', 'no network call'],
      ['XMLHttpRequest', 'no network call'],
      ['WebSocket', 'no network call'],
      ['EventSource', 'no network call'],
      ['sendBeacon', 'no network call'],
      ['http://', 'no network endpoint'],
      ['https://', 'no network endpoint'],
      ['dangerouslySetInnerHTML', 'free text is rendered as text, never as markup'],
      ['innerHTML', 'free text is rendered as text, never as markup'],
      ['outerHTML', 'free text is rendered as text, never as markup'],
      ['document.write', 'no HTML sink'],
      ['insertAdjacentHTML', 'no HTML sink'],
      ['eval(', 'no dynamic code'],
      ['new Function(', 'no dynamic code'],
      ['localStorage', 'storage goes through the adapter (REQ-F04-8)'],
      ['sessionStorage', 'storage goes through the adapter (REQ-F04-8)'],
      ['indexedDB', 'storage goes through the adapter (REQ-F04-8)'],
      ['document.cookie', 'no browser storage outside the adapter'],
      ['console.', 'no health data in logs (AGENTS)'],
    ];

    for (const module of SCANNED_MODULES) {
      const source = strippedSource(module);
      for (const [token, reason] of forbidden) {
        assert.equal(
          source.includes(token),
          false,
          `apps/web/src/${module} must not contain "${token}": ${reason}`,
        );
      }
    }

    // Bite control: the scanned modules really are non-empty and really are scanned.
    assert.match(strippedSource('import/MatchSummary.tsx'), /MatchSummary/);
    assert.match(strippedSource('import/ManualEntryForm.tsx'), /ManualEntryForm/);
    assert.match('<div dangerouslySetInnerHTML={{ __html: x }} />', /dangerouslySetInnerHTML/);
  });

  it('keeps one Worker call site and one hashing site in the shipped app', () => {
    const workerSites = productionModules().filter((module) =>
      /new\s+Worker\s*\(/.test(strippedSource(module)),
    );
    assert.deepEqual(workerSites, ['import/workerClient.ts'], 'new Worker( call sites');

    const hashingSites = productionModules().filter((module) =>
      /crypto\s*(?:\?\.|\.)\s*subtle|\.digest\s*\(/.test(strippedSource(module)),
    );
    assert.deepEqual(hashingSites, ['import/duplicates.ts'], 'SHA-256 call sites');
  });
});
