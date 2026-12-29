/**
 * Phase 09 F03 — Home and Advice wiring pins (AC-F03-5, AC-F03-6, AC-F03-7,
 * AC-F03-8, AC-F03-11; REQ-F03-2, REQ-F03-3, REQ-F03-6, REQ-F03-7; DR-110 D/E).
 *
 * Static, read-only pins over `routes/HomePage.tsx`, `routes/AdvicePage.tsx` and the
 * `advice/**` + `dashboard/**` modules:
 *   - Home keeps exactly one `h1`, the health probe and the Phase 7 review card;
 *   - the Advice tab replaces the F01 stub and renders one `h1`;
 *   - `runEngine` is wired to both screens, subscribed to `adapter.onChange` and fed
 *     by the `AppServices` seam (no store or clock built in a screen);
 *   - the plain-English `why` is read from the `RULES` registry (`.why`);
 *   - no AI surface, no gateway copy and no AI line on either screen.
 *
 * Run: node --test --test-concurrency=1 tests/phase-09/f03-dashboard-home-advice/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');
const webSrc = path.join(repoRoot, 'apps', 'web', 'src');

const AI_LINE = 'AI coach is not part of this build.';

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
}

/** Test-data modules next to the colocated tests are not part of the delivered UI. */
const TEST_DATA_MODULE = /^(?:test-)?fixtures?\.tsx?$/;

function productionFilesUnder(dir, prefix = '') {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const relativePath = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory()) return productionFilesUnder(path.join(dir, entry.name), relativePath);
    return /\.tsx?$/.test(entry.name) &&
      !/\.test\.tsx?$/.test(entry.name) &&
      !TEST_DATA_MODULE.test(entry.name)
      ? [relativePath]
      : [];
  });
}

const F03_MODULES = [
  ...productionFilesUnder(path.join(webSrc, 'advice'), 'advice'),
  ...productionFilesUnder(path.join(webSrc, 'dashboard'), 'dashboard'),
  'routes/HomePage.tsx',
  'routes/AdvicePage.tsx',
].filter((relativePath) => existsSync(path.join(webSrc, relativePath)));

const moduleSources = new Map(
  F03_MODULES.map((module) => [
    module,
    stripComments(readFileSync(path.join(webSrc, module), 'utf8')),
  ]),
);

const allSource = [...moduleSources.values()].join('\n');
const homeSource = moduleSources.get('routes/HomePage.tsx') ?? '';
const advicePageSource = moduleSources.get('routes/AdvicePage.tsx') ?? '';
const engineSource = moduleSources.get('advice/engine.ts') ?? '';

describe('F03 wiring — Home keeps what Phase 7 delivered', () => {
  it('renders exactly one h1 and keeps the review card (health probe lives on Settings)', () => {
    assert.ok(homeSource.length > 0, 'routes/HomePage.tsx is missing');
    assert.equal([...homeSource.matchAll(/<h1\b/g)].length, 1, 'Home must render exactly one h1');
    const settingsSource = stripComments(
      readFileSync(path.join(webSrc, 'routes/SettingsPage.tsx'), 'utf8'),
    );
    assert.match(
      settingsSource,
      /HealthProbe|api\/health/,
      'Settings hosts the /api/health probe',
    );
    assert.doesNotMatch(
      homeSource,
      /fetchHealth|HealthStatus/,
      'Home no longer hosts the health probe (moved to Settings)',
    );
    assert.match(
      homeSource,
      /HomeReviewCards|reviews\/HomeReviewCards|reviews\//,
      'Home keeps the Phase 7 review card',
    );
    assert.match(
      homeSource,
      /HomeDashboard|dashboard\//,
      'Home hosts the F03 dashboard components (today, last activity, advice, adjustments)',
    );
    assert.equal(
      /arrives in a later phase|arrives in feature/i.test(homeSource),
      false,
      'the F01 placeholder copy must be gone from Home',
    );
  });
});

describe('F03 wiring — the Advice tab replaces the stub', () => {
  it('renders exactly one h1, drops the stub copy and reads the why from the registry', () => {
    assert.ok(advicePageSource.length > 0, 'routes/AdvicePage.tsx is missing');
    assert.equal(
      [...advicePageSource.matchAll(/<h1\b/g)].length,
      1,
      'the Advice tab must render exactly one h1',
    );
    assert.equal(
      /arrivesInFeature|arrives in feature/i.test(advicePageSource),
      false,
      'the F01 Advice stub copy must be gone',
    );
    assert.match(advicePageSource, /UI_TRANSLATION_EN/, 'Advice copy comes from translation.ts');

    assert.match(allSource, /\.why\b/, 'the plain-English why is read from the RULES registry');
    assert.match(allSource, /\bRULES\b/, 'the RULES registry is imported, never re-written');
  });
});

describe('F03 wiring — the engine runs on screen load and on an observed write', () => {
  it('calls runEngine from the screens, subscribes to adapter.onChange and uses the seam', () => {
    const callers = allSource.replace(/export\s+(?:async\s+)?function\s+runEngine\s*\(/g, '');
    assert.match(callers, /runEngine\s*\(/, 'the screens must call runEngine');
    assert.match(allSource, /\bonChange\b/, 'the screens must observe adapter.onChange');
    assert.match(allSource, /\.onChange\s*\(/, 'the adapter.onChange subscription');

    assert.match(
      allSource,
      /useAppServices|useOptionalAppServices|useResource/,
      'F03 reads its adapter, clock and zone from the AppServices seam',
    );
    assert.match(allSource, /\.adapter\b|\badapter\b/, 'the adapter comes from AppServices');
    assert.equal(
      /createAppServices|new\s+Date\s*\(\s*\)|Date\.now/.test(allSource),
      false,
      'no screen builds its own clock or services',
    );
  });

  it('keeps the engine calls inside apps/web/src/advice, not inline in the routes', () => {
    for (const route of ['routes/HomePage.tsx', 'routes/AdvicePage.tsx']) {
      const source = moduleSources.get(route) ?? '';
      assert.equal(
        /\bevaluate\s*\(/.test(source),
        false,
        `${route} must not call evaluate() itself`,
      );
      assert.equal(
        /\bapplyAdjustment\s*\(|\bvalidateAdjustment\s*\(/.test(source),
        false,
        `${route} must not call the adjustment pipeline itself`,
      );
    }
    assert.ok(engineSource.length > 0, 'advice/engine.ts is missing');
  });
});

describe('F03 wiring — no AI surface on the two screens', () => {
  it('keeps the single static AI line off Home, the Advice tab and every F03 module', () => {
    for (const module of F03_MODULES) {
      const source = moduleSources.get(module) ?? '';
      assert.equal(
        source.includes(AI_LINE),
        false,
        `the static AI line belongs to Settings, not to ${module}`,
      );
      assert.equal(
        /\bCoach tab\b|\bAsk the coach\b|\bAI coach is\b/i.test(source),
        false,
        `AI copy in ${module}`,
      );
    }

    const settingsSource = stripComments(
      readFileSync(path.join(webSrc, 'routes', 'SettingsPage.tsx'), 'utf8'),
    );
    const translationSource = stripComments(
      readFileSync(path.join(webSrc, 'ui', 'translation.ts'), 'utf8'),
    );
    assert.ok(
      settingsSource.length > 0 && translationSource.includes(AI_LINE),
      'the single static AI line stays in translation.ts and on Settings',
    );
  });

  it('adds no AI route, link or flag to the screens', () => {
    assert.equal(
      /to=["']\/coach["']|to=["']\/ai["']|href=["']\/coach["']|href=["']\/ai["']/.test(allSource),
      false,
      'no AI route link on Home or the Advice tab',
    );
    assert.equal(
      /FLAGS\.ai_coach/.test(allSource),
      false,
      'FLAGS.ai_coach must not reveal any AI surface',
    );
  });
});
