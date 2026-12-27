import { describe, expect, it } from 'vitest';

/**
 * Source scans for the invariants that must hold for every non-test file under
 * `apps/web/src`: no network or storage access, no console output, no external
 * origins, no HTML injection, and a fluid (375 px safe) layout.
 */
const rawFiles = import.meta.glob<string>(['./**/*.{ts,tsx,css}', '!./**/*.test.{ts,tsx}'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

const entries = Object.entries(rawFiles).sort(([left], [right]) => left.localeCompare(right));

function filesMatching(pattern: RegExp): string[] {
  return entries.filter(([, source]) => pattern.test(source)).map(([path]) => path);
}

const PX_WIDTH_PATTERNS = [
  /\b(?:min-|max-)?w-\[(\d+)px\]/g,
  /(?:min|max)?[Ww]idth:\s*['"]?(\d+)px/g,
];

function pixelWidthsAbove320(): string[] {
  const offenders: string[] = [];

  for (const [path, source] of entries) {
    for (const pattern of PX_WIDTH_PATTERNS) {
      for (const match of source.matchAll(pattern)) {
        const px = Number.parseInt(match[1] ?? '', 10);
        if (Number.isFinite(px) && px > 320) {
          offenders.push(`${path}: ${match[0]}`);
        }
      }
    }
  }

  return offenders;
}

describe('web source invariants', () => {
  it('scans the whole web source tree', () => {
    const paths = entries.map(([path]) => path);

    expect(paths).toContain('./main.tsx');
    expect(paths).toContain('./App.tsx');
    expect(paths).toContain('./index.css');
    expect(paths).toContain('./components/AppShell.tsx');
    expect(paths).toContain('./components/BottomNav.tsx');
    expect(paths).toContain('./components/MoreSheet.tsx');
    expect(paths).toContain('./components/HelpSheet.tsx');
    expect(paths).toContain('./components/ui/InfoTip.tsx');
    expect(paths).toContain('./routes/HomePage.tsx');
    expect(paths).toContain('./routes/PlanUpdatePage.tsx');
    expect(paths).toContain('./dashboard/WeekStrip.tsx');
    expect(paths).toContain('./dashboard/DaySchedule.tsx');
    expect(paths).toContain('./ui/glossary.ts');
    expect(paths).toContain('./routes/PlanPage.tsx');
    expect(paths).toContain('./routes/ReviewsPage.tsx');
    expect(paths).toContain('./routes/SettingsPage.tsx');
    expect(paths).toContain('./routes/NotFoundPage.tsx');
    expect(paths).toContain('./dev/LoadDemoProfileStub.tsx');
    // Phase 06 F01 (DR-76 item 2, pre-authorized, additive): the written modules are scanned.
    expect(paths).toContain('./import/types.ts');
    expect(paths).toContain('./import/activity.ts');
    expect(paths).toContain('./import/duplicates.ts');
    expect(paths).toContain('./import/activityStore.ts');
    expect(paths).toContain('./storage/localDb.ts');
    // Phase 06 F03 (DR-76 item 2, pre-authorized, additive): the worker boundary and the import UI.
    expect(paths).toContain('./import/parse.worker.ts');
    expect(paths).toContain('./import/workerClient.ts');
    expect(paths).toContain('./import/services.tsx');
    expect(paths).toContain('./import/ImportPanel.tsx');
    expect(paths).toContain('./import/PreviewForm.tsx');
    // Phase 06 F04 (DR-76 item 2, pre-authorized, additive): manual entry, matching and the
    // derived session statuses.
    expect(paths).toContain('./import/match.ts');
    expect(paths).toContain('./import/ManualEntryForm.tsx');
    expect(paths).toContain('./import/MatchSummary.tsx');
    // Phase 10 F02 (DR-120, DR-123 D, pre-authorized, additive): the offline calendar download.
    expect(paths).toContain('./calendar/planIcsExport.ts');
    expect(paths).toContain('./calendar/downloadIcs.ts');
    expect(paths).toContain('./calendar/IcsDownloadButton.tsx');
  });

  it('contains no network access outside the health client', () => {
    const offenders = entries
      .filter(([path]) => path !== './api/health.ts')
      .filter(([, source]) => /\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon/.test(source))
      .map(([path]) => path);

    expect(offenders).toStrictEqual([]);
  });

  it('the health client is the only fetch call site and uses no other transport', () => {
    const health = entries.find(([path]) => path === './api/health.ts')?.[1] ?? '';

    expect(health).toContain("'/api/health'");
    expect(health).toMatch(/\bfetch\(/);
    expect(health).not.toMatch(/XMLHttpRequest|WebSocket|sendBeacon/);
  });

  // DR-10 (PM pre-authorization, F06 card): the dev-only demo stub writes one
  // localStorage marker. The exemption is scoping only — every other non-test
  // file keeps the full storage ban, and the non-localStorage APIs stay banned
  // in the exempt file too. The pinning tests below keep the exception tight.
  const DEV_DEMO_STUB = './dev/LoadDemoProfileStub.tsx';
  // DR-142: the theme preference module is the only other localStorage call site; it reads and
  // writes one non-sensitive preference key so Light/Dark/System survives a reload.
  const THEME_PREFERENCE = './ui/themePreference.ts';
  const BROWSER_STORAGE_PATTERN = /localStorage|sessionStorage|indexedDB|document\.cookie/;
  const ALLOWED_STORAGE_FILES = new Set([DEV_DEMO_STUB, THEME_PREFERENCE]);

  it('contains no browser storage access outside the dev-only demo stub and theme preference module', () => {
    const offenders = entries
      .filter(([path]) => !ALLOWED_STORAGE_FILES.has(path))
      .filter(([, source]) => BROWSER_STORAGE_PATTERN.test(source))
      .map(([path]) => path);

    expect(offenders).toStrictEqual([]);
  });

  it('DR-10: keeps sessionStorage, indexedDB and document.cookie banned in the dev-only demo stub', () => {
    const stub = entries.find(([path]) => path === DEV_DEMO_STUB)?.[1] ?? '';

    expect(stub).not.toMatch(/sessionStorage|indexedDB|document\.cookie/);
  });

  it('DR-10: the dev-only demo stub still only writes its marker', () => {
    const stub = entries.find(([path]) => path === DEV_DEMO_STUB)?.[1] ?? '';

    expect(filesMatching(/\blocalStorage\b/)).toStrictEqual([DEV_DEMO_STUB, THEME_PREFERENCE]);

    const localStorageReferences = stub.match(/\blocalStorage\b/g) ?? [];
    expect(localStorageReferences).toHaveLength(1);

    const setItemCalls = stub.match(/\.setItem\s*\(/g) ?? [];
    expect(setItemCalls).toHaveLength(1);
    expect(stub).toMatch(/localStorage\.setItem\(\s*'coach\.dev\.demoProfileStub'\s*,\s*'1'\s*\)/);

    const withoutMarkerWrite = stub.replace(
      /localStorage\.setItem\(\s*'coach\.dev\.demoProfileStub'\s*,\s*'1'\s*\)/,
      '',
    );
    expect(withoutMarkerWrite).not.toMatch(
      /localStorage|\.(?:setItem|getItem|removeItem|clear)\s*\(/,
    );
    expect(stub).not.toMatch(/\b(?:getItem|removeItem|clear)\b/);
  });

  it('DR-142: the theme preference module only reads and writes the single theme key', () => {
    const theme = entries.find(([path]) => path === THEME_PREFERENCE)?.[1] ?? '';

    expect(theme).not.toMatch(/sessionStorage|indexedDB|document\.cookie/);
    expect(theme.match(/\blocalStorage\s*\./g) ?? []).toHaveLength(2);
    expect(theme.match(/localStorage\.getItem\(\s*'coach\.theme\.preference'\s*\)/g)).toHaveLength(1);
    expect(
      theme.match(/localStorage\.setItem\(\s*'coach\.theme\.preference'\s*,\s*value\s*\)/g),
    ).toHaveLength(1);
    expect(theme).not.toMatch(/localStorage\.(?:removeItem|clear)/);
  });

  it('AC-F06-9: only the dev stub module and SettingsPage reference the stub', () => {
    const references = entries
      .filter(([, source]) => /LoadDemoProfileStub/.test(source))
      .map(([path]) => path);

    expect(references).toStrictEqual([DEV_DEMO_STUB, './routes/SettingsPage.tsx']);
  });

  it('contains no console output', () => {
    expect(filesMatching(/\bconsole\./)).toStrictEqual([]);
  });

  // DR-69 B (Phase 05 F02, QA-only, pre-authorized, exact): `navigator.storage`
  // is a browser storage API, so it joins this scan the same way the dev stub's
  // `localStorage` did — one positively identified call site, everything else
  // still banned, and the exemption pinned so it cannot grow.
  const PERSIST_HELPER = './storage/persist.ts';
  const NAVIGATOR_STORAGE_PATTERN = /navigator\s*\??\.\s*storage/;
  /** Prose may name the API; only code counts (`f02-source-scan` uses the same rule). */
  const stripComments = (source: string): string =>
    source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

  it('F02: the persist helper is the only navigator.storage call site', () => {
    const callSites = entries
      .filter(([, source]) => NAVIGATOR_STORAGE_PATTERN.test(stripComments(source)))
      .map(([path]) => path);

    expect(callSites).toStrictEqual([PERSIST_HELPER]);
  });

  it('F02: the persist helper only ever asks for persistence and reads no data', () => {
    const persist = stripComments(entries.find(([path]) => path === PERSIST_HELPER)?.[1] ?? '');

    expect(persist).toMatch(/requestPersistentStorage/);
    expect(persist.match(NAVIGATOR_STORAGE_PATTERN) ?? []).toHaveLength(1);
    // Only the advisory permission call — no quota/estimate probing, no origin
    // directory access, and no read of any stored record.
    expect(persist).not.toMatch(/\.(?:estimate|getDirectory|persisted)\s*\(/);
    expect(persist).not.toMatch(/\.(?:getItem|setItem|removeItem|clear)\s*\(|\bindexedDB\b/);
  });

  it('F02: the Settings banner text lives in exactly one file, the Phase 9 translation', () => {
    expect(
      filesMatching(
        /Storage permission was denied\. Your data stays on this device, but the browser may clear it\./,
      ),
    ).toStrictEqual(['./ui/translation.ts']);
  });

  // DR-74 §C / AC-F01-10 (Phase 06 F01, pre-authorized, additive): WebCrypto is the single digest
  // path for the import write path, and it lives in exactly one module. Positive pins only.
  const DUPLICATES_MODULE = './import/duplicates.ts';

  it('F01: crypto.subtle has exactly one call site, in the duplicate helper', () => {
    expect(filesMatching(/crypto\s*\.\s*subtle/)).toStrictEqual([DUPLICATES_MODULE]);
  });

  it('F01: the duplicate and digest helpers never touch the network', () => {
    const duplicates = entries.find(([path]) => path === DUPLICATES_MODULE)?.[1] ?? '';

    expect(duplicates).toMatch(/subtle\.digest/);
    expect(duplicates).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|https?:\/\//);
  });

  // DR-74 §B / REQ-F03-2 (Phase 06 F03, pre-authorized, additive): the worker is created in
  // exactly one module and the worker file stays a thin adapter. Positive pins only.
  const WORKER_CLIENT = './import/workerClient.ts';
  const WORKER_FILE = './import/parse.worker.ts';

  it('F03: new Worker( has exactly one call site, in the worker client', () => {
    expect(filesMatching(/\bnew\s+Worker\s*\(/)).toStrictEqual([WORKER_CLIENT]);
  });

  it('F03: the worker client is one-shot, bounded by 10 s and free of network/console', () => {
    const client = entries.find(([path]) => path === WORKER_CLIENT)?.[1] ?? '';

    expect(client).toMatch(/new Worker\(/);
    expect(client).toMatch(/\.terminate\(\)/);
    expect(client).toMatch(/DEFAULT_PARSE_TIMEOUT_MS = 10_000/);
    expect(client).toMatch(/export function createWorkerParseFile\(/);
    expect(client).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|console\./);
  });

  it('F03: the worker file only relays messages to the pure parser', () => {
    const worker = entries.find(([path]) => path === WORKER_FILE)?.[1] ?? '';

    expect(worker).toMatch(/onmessage/);
    expect(worker).toMatch(/parseActivityFile\(/);
    expect(worker).toMatch(/postMessage\(/);
    expect(worker).not.toMatch(
      /\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|console\.|localStorage|indexedDB/,
    );
  });

  it('F03: the import components construct no worker, no adapter and no clock', () => {
    for (const path of [
      './import/ImportPanel.tsx',
      './import/PreviewForm.tsx',
      './routes/PlanPage.tsx',
    ]) {
      const source = entries.find(([entry]) => entry === path)?.[1] ?? '';

      expect(source).not.toMatch(
        /\bnew Worker\s*\(|crypto\s*\.\s*subtle|createBrowserActivityStore|new Date\(\)|\bfetch\s*\(|console\./,
      );
      expect(source).not.toMatch(/from\s+['"]@coach\//);
    }
  });

  it('contains no HTML injection surface', () => {
    expect(
      filesMatching(/dangerouslySetInnerHTML|\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML/),
    ).toStrictEqual([]);
  });

  it('contains no external origin', () => {
    expect(filesMatching(/https?:\/\/|\/\/cdn|\/\/unpkg|\/\/fonts\./i)).toStrictEqual([]);
  });

  it('contains no fixed width above 320 px', () => {
    expect(pixelWidthsAbove320()).toStrictEqual([]);
  });

  it('gives the five bottom-nav slots a tap target of at least 44 px', () => {
    const bottomNav = entries.find(([path]) => path === './components/BottomNav.tsx')?.[1] ?? '';

    expect(bottomNav).toMatch(/min-h-11|min-h-\[44px\]|min-h-\[2\.75rem\]/);
    expect((bottomNav.match(/<li\b/g) ?? []).length).toBe(5);
  });

  it('renders the five-slot bottom nav and More sheet copy from the translation file', () => {
    const bottomNav = entries.find(([path]) => path === './components/BottomNav.tsx')?.[1] ?? '';
    const moreSheet = entries.find(([path]) => path === './components/MoreSheet.tsx')?.[1] ?? '';

    expect(bottomNav).toContain('UI_TRANSLATION_EN.nav');
    for (const key of [
      'primaryLabel',
      'home',
      'plan',
      'progress',
      'updatePlan',
      'updatePlanLabel',
      'more',
      'moreLabel',
    ]) {
      expect(bottomNav).toMatch(new RegExp(`\\bnav\\.${key}\\b`));
    }
    expect(bottomNav).toContain("'/plan/update'");
    expect(moreSheet).toContain('UI_TRANSLATION_EN.nav');
    for (const key of ['strength', 'advice', 'fitness', 'settings', 'reviews']) {
      expect(moreSheet).toContain(`key: '${key}'`);
    }
    expect(moreSheet).toContain("'/strength'");
    expect(moreSheet).toContain("'/reviews'");
    expect(moreSheet).toContain('nav.help');
    const helpSheet = entries.find(([path]) => path === './components/HelpSheet.tsx')?.[1] ?? '';
    expect(helpSheet).toContain('GLOSSARY_TERMS');
    expect(helpSheet).toContain('nav.helpTitle');
    expect(bottomNav).not.toMatch(/\{[^}]*dangerously/);
  });

  // Phase 06 F04 (DR-76 item 2, pre-authorized, additive): the matching module is pure, the
  // session status is derived on read and never stored, and the manual form validates with the
  // shared draft schema. Positive pins only; no existing assertion is relaxed.
  const MATCH_MODULE = './import/match.ts';
  const MANUAL_FORM = './import/ManualEntryForm.tsx';
  const MATCH_SUMMARY = './import/MatchSummary.tsx';

  it('F04: the matching module reads no clock, no randomness and no I/O', () => {
    const match = entries.find(([path]) => path === MATCH_MODULE)?.[1] ?? '';

    expect(match).toMatch(/export function matchActivities\(/);
    expect(match).toMatch(/export function resolvePlannedSessionId\(/);
    expect(match).toMatch(/DONE_RATIO = 0\.7/);
    expect(match).toMatch(/PARTIAL_RATIO = 0\.3/);
    expect(match).not.toMatch(
      /\bnew Date\s*\(|Date\.now\(|\bMath\.random\b|\bIntl\.|globalThis\.crypto|\bfetch\s*\(|console\.|localStorage/,
    );
  });

  it('F04: no module writes a plan record or a derived status', () => {
    expect(filesMatching(/\bwrite\(\s*['"]plans['"]|\bsavePlan\b/)).toStrictEqual([]);
    // Session status is derived, never persisted: the summary component only renders what it is
    // handed and never computes or stores a status of its own.
    const summary = entries.find(([path]) => path === MATCH_SUMMARY)?.[1] ?? '';

    expect(summary).not.toMatch(/status\s*:\s*['"]|matchActivities\s*\(/);
    for (const path of [MATCH_MODULE, MATCH_SUMMARY]) {
      const source = entries.find(([entry]) => entry === path)?.[1] ?? '';

      expect(source).not.toMatch(/\.(?:write|saveActivity|listActivities|listPlans)\s*\(/);
    }
  });

  it('F04: the manual entry form validates with the shared draft schema and writes nothing', () => {
    const manual = entries.find(([path]) => path === MANUAL_FORM)?.[1] ?? '';

    expect(manual).toMatch(/activityDraftSchema\.safeParse\(/);
    expect(manual).toMatch(/FUTURE_TOLERANCE_MS = 5 \* 60 \* 1000/);
    expect(manual).not.toMatch(
      /saveActivity\s*\(|\.write\s*\(|listActivities\s*\(|\bfetch\s*\(|dangerouslySetInnerHTML|console\.|@coach\//,
    );
  });

  it('F04: the four UI status words live in exactly one module', () => {
    expect(filesMatching(/'(?:Done|Partial|Missed|Planned)'/)).toStrictEqual([MATCH_SUMMARY]);
  });

  it('F04: the route derives "missed on open" with the injected clock and zone', () => {
    const planPage = entries.find(([path]) => path === './routes/PlanPage.tsx')?.[1] ?? '';

    expect(planPage).toMatch(/matchActivities\(\{/);
    expect(planPage).toMatch(/today:\s*deriveLocalDate\(now\(\), timeZone\)/);
    expect(planPage).toMatch(/store\.listActivities\(\)/);
    expect(planPage).toMatch(/store\.listPlans\(\)/);
    // Freshness after a save comes from re-reading, never from a store mutation.
    expect(planPage).not.toMatch(/\.(?:write|saveActivity|savePlan)\s*\(/);
  });

  // Phase 07 F01 (DR-86, DR-88 pre-authorized, additive): the review seam, the draft record, the
  // pending derivation and the Home card are scanned like every other module. Positive pins only;
  // no existing assertion is relaxed.
  const REVIEW_MODULES = [
    './reviews/store.ts',
    './reviews/draft.ts',
    './reviews/pending.ts',
    './reviews/services.tsx',
    './reviews/translation.ts',
    './reviews/HomeReviewCards.tsx',
  ] as const;
  const REVIEW_SERVICES = './reviews/services.tsx';
  const REVIEW_CARD = './reviews/HomeReviewCards.tsx';
  const REVIEW_PENDING = './reviews/pending.ts';
  const REVIEW_TRANSLATION = './reviews/translation.ts';

  it('F01: the six review modules are part of the scanned web source', () => {
    const paths = entries.map(([path]) => path);

    for (const path of REVIEW_MODULES) {
      expect(paths).toContain(path);
    }
  });

  it('F01: the pending derivation reads no clock, no randomness and no I/O', () => {
    const pending = entries.find(([path]) => path === REVIEW_PENDING)?.[1] ?? '';

    expect(pending).toMatch(/export function derivePendingReviews\(/);
    expect(pending).toMatch(/export function zonedInstantFromLocalDate\(/);
    expect(pending).not.toMatch(
      /\bDate\.now\(|\bMath\.random\b|\bnew Date\(\)|\bfetch\s*\(|console\.|localStorage|@coach\/storage/,
    );
  });

  it('F01: the Home card injects no HTML and takes its copy from the translation module', () => {
    const card = entries.find(([path]) => path === REVIEW_CARD)?.[1] ?? '';

    expect(card).toMatch(/from '\.\/translation'/);
    expect(card).toMatch(/REVIEW_UI_EN\./);
    expect(card).not.toMatch(/dangerouslySetInnerHTML|\.innerHTML\b|\.outerHTML\b|console\./);
  });

  it('F01: the review card copy lives in exactly one file', () => {
    expect(filesMatching(/'No reviews pending'/)).toStrictEqual([REVIEW_TRANSLATION]);
  });

  it('F01: the local adapter for reviews is built only by the review services module', () => {
    expect(filesMatching(/createLocalAdapter\(/)).toStrictEqual([
      REVIEW_SERVICES,
      './storage/localDb.ts',
    ]);
  });

  it('F01: the review services build the database inside a function, never at import time', () => {
    const services = entries.find(([path]) => path === REVIEW_SERVICES)?.[1] ?? '';

    expect(services).toMatch(/export function createBrowserReviewServices\(/);
    expect(services).toMatch(/export function getBrowserReviewServices\(/);
    // The only `createLocalAdapter(` call sits inside `createBrowserReviewServices`.
    const [beforeCall, afterCall = ''] = services.split(
      'export function createBrowserReviewServices(',
    );
    expect(beforeCall).not.toMatch(/createLocalAdapter\(/);
    expect(afterCall).toMatch(/createLocalAdapter\(/);
  });
});
