/**
 * F03 — source pins for the worker/upload/preview/save feature (AC-F03-10,
 * AC-F03-11, AC-F03-12; REQ-F03-1, REQ-F03-2, REQ-F03-8).
 *
 * These are static, positive pins on the shipped source — the behaviours behind them
 * are covered by the `*.acceptance.test.ts(x)` suites, which cannot observe a call
 * site that never runs in jsdom (a real `Worker`) or a route that was not rendered.
 *
 * What is pinned, and why:
 * - the contracted modules exist and export the contracted names (the card's
 *   §Interface Contract);
 * - `new Worker(` has exactly one call site (`import/workerClient.ts`, REQ-F03-2) and
 *   `crypto.subtle` stays in `import/duplicates.ts` (no second hashing site);
 * - `PlanPage` still mounts `<ImportPanel />`, keeps one `<h1>` reading `Plan` and
 *   renders no `<a>` (REQ-F03-8, AC-F03-11);
 * - the route tree and the nav gain no import/upload entry (DR-75 item 10);
 * - the F03 modules hold no network, HTML-injection, console or browser-storage sink
 *   (AC-F03-10/12, AGENTS).
 *
 * Comments are stripped before scanning, so documentation may name a forbidden API.
 *
 * Run: node --test --test-concurrency=1 tests/phase-06/f03-import-ui/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');
const webSrc = path.join(repoRoot, 'apps', 'web', 'src');

/** The modules this feature owns (card §Allowed Files). */
const F03_MODULES = [
  'import/parse.worker.ts',
  'import/workerClient.ts',
  'import/services.tsx',
  'import/ImportPanel.tsx',
  'import/PreviewForm.tsx',
];

/** Every module scanned for sinks, including the page that mounts the panel. */
const SCANNED_MODULES = [...F03_MODULES, 'routes/PlanPage.tsx'];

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

describe('REQ-F03-1/2/3/4/5 — the contracted modules exist and export the contract', () => {
  it('ships the worker adapter, client, services, panel, form and the page mount', () => {
    for (const module of SCANNED_MODULES) {
      assert.equal(existsSync(path.join(webSrc, module)), true, `missing apps/web/src/${module}`);
    }

    const worker = strippedSource('import/parse.worker.ts');
    assert.match(
      worker,
      /parseActivityFile/,
      'the adapter must call parseActivityFile (REQ-F03-1)',
    );
    assert.match(
      worker,
      /onmessage|addEventListener\(\s*['"]message['"]/,
      'the adapter must receive messages on the worker scope (REQ-F03-1)',
    );
    assert.match(worker, /postMessage/, 'the adapter must post its reply (REQ-F03-1)');

    const client = strippedSource('import/workerClient.ts');
    assert.match(client, /createWorkerParseFile/, 'workerClient must export createWorkerParseFile');

    const services = strippedSource('import/services.tsx');
    assert.match(services, /ImportServicesProvider/, 'services must export ImportServicesProvider');
    assert.match(services, /useImportServices/, 'services must export useImportServices');
    for (const field of ['store', 'parseFile', 'now', 'timeZone']) {
      assert.match(services, new RegExp(`\\b${field}\\b`), `ImportServices must carry ${field}`);
    }

    const panel = strippedSource('import/ImportPanel.tsx');
    assert.match(panel, /ImportPanel/, 'ImportPanel must be exported');
    assert.match(panel, /ImportPanelState/, 'ImportPanel must declare the contracted state type');

    const form = strippedSource('import/PreviewForm.tsx');
    assert.match(form, /PreviewForm/, 'PreviewForm must be exported');
    assert.match(form, /PreviewFormProps/, 'PreviewForm must declare the contracted props type');

    const page = strippedSource('routes/PlanPage.tsx');
    assert.match(page, /ImportPanel/, 'PlanPage must mount <ImportPanel /> (REQ-F03-8)');
  });
});

describe('AC-F03-10 — one worker call site, one hashing site', () => {
  it('constructs a Worker in import/workerClient.ts only', () => {
    const callSites = productionModules().filter((module) =>
      /new\s+Worker\s*\(/.test(strippedSource(module)),
    );

    assert.deepEqual(
      callSites,
      ['import/workerClient.ts'],
      'new Worker( call sites in apps/web/src',
    );

    // Bite control: the detector really fires on the token it forbids elsewhere.
    assert.match(
      'const worker = new Worker(new URL("./x.ts", import.meta.url));',
      /new\s+Worker\s*\(/,
    );
    assert.doesNotMatch('const worker = createWorkerParseFile();', /new\s+Worker\s*\(/);
  });

  it('keeps crypto.subtle in import/duplicates.ts and out of the F03 modules', () => {
    const duplicates = strippedSource('import/duplicates.ts');
    assert.match(duplicates, /\.digest\s*\(\s*['"]SHA-256['"]/, 'sha256Hex must use SHA-256');

    for (const module of SCANNED_MODULES) {
      assert.equal(
        /crypto\s*(?:\?\.|\.)\s*subtle|\.digest\s*\(/.test(strippedSource(module)),
        false,
        `apps/web/src/${module} must not add a second hashing site (REQ-F01-5)`,
      );
    }

    // The panel still uses the shared helper rather than hashing itself (REQ-F03-6).
    assert.match(strippedSource('import/ImportPanel.tsx'), /sha256Hex/);
  });
});

describe('AC-F03-11 — the /plan page and the route tree are unchanged', () => {
  it('keeps one <h1> reading Plan, mounts the panel and renders no link', () => {
    const page = readSource('routes/PlanPage.tsx');

    const headings = page.match(/<h1\b/g) ?? [];
    assert.equal(headings.length, 1, 'PlanPage must render exactly one <h1>');
    // Phase 09 F04 QA-only re-pin (DR-111 C, exact and stricter): the PlanPage h1
    // now reads its label from the one translation file, whose `nav.plan` value is
    // still exactly "Plan". The route file itself still renders no `<a>` (the F04
    // links live in the Plan dashboard body).
    assert.match(
      page,
      /\{UI_TRANSLATION_EN\.nav\.plan\}/,
      'the <h1> must read "Plan" from the translation file',
    );
    assert.match(
      strippedSource('ui/translation.ts'),
      /plan:\s*'Plan'/,
      'UI_TRANSLATION_EN.nav.plan must still be "Plan"',
    );
    assert.equal((page.match(/<a\b/g) ?? []).length, 0, 'PlanPage must render no <a> element');
    // QA guard re-pin (Phase 06 phase-end pass, DR-76 item 3; QA test-asset
    // correction, nothing weakened): F04 gives the panel an `onSaved` prop, so
    // the mount is `<ImportPanel onSaved={…} />` and the old
    // `<ImportPanel />`-only regex no longer matches. The pin is now textual and
    // stricter — the exact named import from `../import/ImportPanel` **and** the
    // JSX mount carrying the derived re-read callback.
    assert.match(
      page,
      /import\s*\{\s*ImportPanel\s*,\s*selectPlan\s*\}\s*from\s*'\.\.\/import\/ImportPanel';/,
      'PlanPage must import ImportPanel and selectPlan from ../import/ImportPanel',
    );
    assert.match(page, /<ImportPanel\b/, 'PlanPage must mount <ImportPanel>');
    assert.match(
      page,
      /<ImportPanel\s+onSaved=\{[^}]+\}\s*\/>/,
      'PlanPage must mount <ImportPanel onSaved={…} /> so a save re-reads the store',
    );
  });

  it('adds no import/upload route or nav entry', () => {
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

describe('AC-F03-10/12 — no network, HTML, console or browser-storage sink', () => {
  it('keeps every F03 module free of network, HTML-injection, logging and storage APIs', () => {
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
      ['localStorage', 'storage goes through the adapter (REQ-F03-9)'],
      ['sessionStorage', 'storage goes through the adapter (REQ-F03-9)'],
      ['indexedDB', 'storage goes through the adapter (REQ-F03-9)'],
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

    // Bite control: the panel and the form really are scanned, not empty matches.
    assert.match(strippedSource('import/ImportPanel.tsx'), /ImportPanel/);
    assert.match(strippedSource('import/PreviewForm.tsx'), /PreviewForm/);
  });
});
