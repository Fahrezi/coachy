/**
 * F02 — the Settings persistence banner (AC-F02-9, AC-F02-10, REQ-F02-7, DR-67).
 *
 * Runs the real Settings page and the real route tree under jsdom with a
 * controlled `navigator.storage` (see `probe/scenarios.tsx`), and asserts:
 *   - exactly one `role="status"` region with the fixed text when persistence is
 *     denied (`false` and `undefined`), rendered as text and inside `<main>`;
 *   - nothing for `granted` / `unavailable` (no storage, throw, rejection,
 *     non-function persist) and nothing for an unknown result value;
 *   - persistence requested exactly once per mount, also across re-renders with
 *     an unstable manager identity, and only from the Settings page;
 *   - the existing page contract (h1, placeholder copy, four nav links, no new
 *     control/test id) is byte-identical and no tap target was added;
 *   - no console output, no network call, no browser-storage write, no user data.
 *
 * Run: node --test tests/phase-05/f02-*\/*.test.mjs
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { BANNER_TEXT, runF02Probe } from './f02-probe-helpers.mjs';

const NAV = [
  { label: 'Home', href: '/' },
  { label: 'Plan', href: '/plan' },
  { label: 'Trends', href: '/trends' },
  { label: 'Advice', href: '/advice' },
  { label: 'Strength', href: '/strength' },
  { label: 'Fitness', href: '/fitness' },
  { label: 'Settings', href: '/settings' },
];

const REAL_SETTINGS_LINES = [
  'Everything on this screen stays on this device.',
  'Your training data is stored only in this browser on this device.',
  'AI coach is not part of this build.',
];

function assertRealSettingsCopy(facts, label) {
  assert.equal(facts.placeholderPresent, false, `${label}: the old placeholder copy is gone`);
  for (const line of REAL_SETTINGS_LINES) {
    assert.equal(facts.text.includes(line), true, `${label}: missing Settings line "${line}"`);
  }
  assert.equal(
    /later phase/i.test(facts.text),
    false,
    `${label}: Settings must not claim the screen arrives in a later phase`,
  );
}

// The probe bundles with an esbuild plugin, so it is asynchronous; module-scope
// `await` keeps one bundle per `(dev, stub)` pair for the whole file.
const prodProbe = await runF02Probe({ dev: false });
const devProbe = await runF02Probe({ dev: true });
const stubProbe = await runF02Probe({ dev: false, persistStub: 'unknown' });

const prod = prodProbe.report.scenarios;
const dev = devProbe.report.scenarios;

function assertNoSideEffects(scenario, label) {
  assert.deepEqual(scenario.consoleCalls ?? [], [], `${label} logged to the console`);
  assert.deepEqual(scenario.networkCalls ?? [], [], `${label} performed a network request`);
  assert.deepEqual(scenario.storageCalls ?? [], [], `${label} touched browser storage`);
  assert.deepEqual(scenario.problems ?? [], [], `${label} raised an unhandled error`);
}

function assertSingleBanner(facts, label, { insideMain = false } = {}) {
  assert.equal(facts.statusRegions.length, 1, `${label}: exactly one role="status" region`);
  const region = facts.statusRegions[0];
  assert.equal(region.role, 'status', `${label}: role must be status`);
  assert.ok(
    ['P', 'DIV', 'SPAN', 'SECTION'].includes(region.tag),
    `${label}: the region must be a text-bearing element, saw <${region.tag}>`,
  );
  assert.equal(region.text, BANNER_TEXT, `${label}: fixed banner text, byte-identical`);
  assert.equal(region.childElementCount, 0, `${label}: the banner is a text node, never markup`);
  // `inMain` is a property of the surrounding shell, not of the banner: the
  // direct `<SettingsPage />` mounts have no AppShell, the route-tree mounts do.
  // Both directions are pinned, so a banner rendered outside `<main>` on the real
  // route is still a failure.
  assert.equal(region.inMain, insideMain, `${label}: banner placement relative to <main>`);
  assert.equal(facts.bannerOccurrences, 1, `${label}: the banner text appears exactly once`);
}

function assertNoBanner(facts, label) {
  assert.deepEqual(facts.statusRegions, [], `${label}: no role="status" region`);
  assert.equal(facts.bannerOccurrences, 0, `${label}: no banner text`);
  assert.equal(facts.text.includes('Storage permission'), false, `${label}: no banner copy`);
}

function assertNav(facts, label, activeLabel) {
  assert.deepEqual(
    facts.navLinks.map((link) => ({ label: link.text, href: link.href })),
    NAV,
    `${label}: the seven primary nav links are exact`,
  );
  assert.deepEqual(
    facts.navLinks.filter((link) => link.ariaCurrent === 'page').map((link) => link.text),
    [activeLabel],
    `${label}: the active nav link is unchanged`,
  );
  assert.equal(
    facts.navLinks.every((link) => link.inMain === false),
    true,
    `${label}: nav stays outside <main>`,
  );
}

describe('AC-F02-9 — denied renders exactly one fixed warning region', () => {
  const denied = prod.deniedFalse;

  it('renders one role="status" region with the fixed text, inside <main>', () => {
    assertSingleBanner(denied.facts, 'denied');
  });

  it('renders the banner as plain text with no user data and no HTML', () => {
    const region = denied.facts.statusRegions[0];

    assert.equal(region.text, BANNER_TEXT);
    assert.equal(/\d{4}-\d{2}-\d{2}/.test(region.text), false, 'no dates or record data');
    assert.equal(/[{}[\]<>]/.test(region.text), false, 'no markup or serialized data');
    assert.equal(/note|health|rpe|pain/i.test(region.text), false, 'no record field names');
    assert.deepEqual(denied.facts.dangerousElements, {
      script: 0,
      iframe: 0,
      object: 0,
      embed: 0,
      img: 0,
    });
    assert.deepEqual(denied.facts.handlerAttributes, [], 'no inline event handler');
  });

  it('requests persistence exactly once, with no arguments', () => {
    assert.equal(denied.persistCalls, 1);
    assert.deepEqual(denied.persistArgs, [[]]);
  });

  it('produces no console output, no network call and no storage write', () => {
    assertNoSideEffects(denied, 'denied');
  });

  it('keeps the real Settings page contract and adds no banner-specific control', () => {
    assert.deepEqual(denied.facts.h1, ['Settings']);
    // Phase 09 F01 re-pin (DR-110 C, exact): the real Settings screen renders the
    // h1 plus its section headings (Storage, AI coach) in this error-path probe.
    // Phase 11 F02 re-pin (DR-136 B, QA-only exact/stricter): the new "Demo data"
    // <h2> section adds a fourth heading.
    assert.equal(denied.facts.headingCount, 4);
    // The direct mount has no AppShell, so the `<main>` wrapper (pinned to exactly
    // one by the route-tree scenario below) is absent here.
    assert.equal(denied.facts.mainCount, 0);
    assertRealSettingsCopy(denied.facts, 'denied');
    // In this probe environment (no IndexedDB) the real Settings resource renders
    // its ErrorLine Retry button, and the shipped Phase 11 F02 section adds its own
    // "Load demo data" button; the banner itself adds no button.
    assert.deepEqual(
      denied.facts.buttons.map((button) => button.text),
      ['Retry', 'Load demo data'],
      'the real Settings screen renders its resource Retry control plus Load demo data',
    );
    assert.deepEqual(denied.facts.testIds, [], 'the banner adds no data-testid');
    assert.equal(denied.facts.forms, 0);
    assert.equal(denied.facts.inputs, 0);
    assert.deepEqual(denied.facts.anchors, [], 'the direct mount adds no link');
  });
});

describe('AC-F02-9 — a persist() that resolves undefined is treated as denied', () => {
  const undefinedResult = prod.deniedUndefined;

  it('renders the same single banner as an explicit denial', () => {
    assertSingleBanner(undefinedResult.facts, 'undefined result');
    assert.equal(undefinedResult.facts.statusRegions[0].text, BANNER_TEXT);
  });

  it('requests persistence exactly once and stays silent', () => {
    assert.equal(undefinedResult.persistCalls, 1);
    assert.deepEqual(undefinedResult.persistArgs, [[]]);
    assertNoSideEffects(undefinedResult, 'undefined result');
  });
});

describe('AC-F02-9 — granted, unavailable and unknown results render nothing', () => {
  it('granted renders no region and requests once', () => {
    assertNoBanner(prod.granted.facts, 'granted');
    assert.equal(prod.granted.persistCalls, 1);
    assertNoSideEffects(prod.granted, 'granted');
  });

  it('no navigator.storage renders nothing and throws nothing', () => {
    assertNoBanner(prod.noStorage.facts, 'no storage');
    assert.deepEqual(prod.noStorage.problems, []);
    assert.deepEqual(prod.noStorage.facts.h1, ['Settings'], 'the page still renders');
    assertRealSettingsCopy(prod.noStorage.facts, 'no storage');
  });

  it('a synchronous throw renders nothing and is not reported as a page error', () => {
    assertNoBanner(prod.persistThrows.facts, 'persist throws');
    assert.equal(prod.persistThrows.persistCalls, 1);
    assert.deepEqual(prod.persistThrows.problems, []);
    assertNoSideEffects(prod.persistThrows, 'persist throws');
  });

  it('a rejected promise renders nothing and leaves no unhandled rejection', () => {
    assertNoBanner(prod.persistRejects.facts, 'persist rejects');
    assert.equal(prod.persistRejects.persistCalls, 1);
    assert.deepEqual(prod.persistRejects.problems, []);
    assertNoSideEffects(prod.persistRejects, 'persist rejects');
  });

  it('a non-function persist renders nothing', () => {
    assertNoBanner(prod.persistNonFunction.facts, 'persist non-function');
    assert.deepEqual(prod.persistNonFunction.problems, []);
  });

  it('an unknown result value renders nothing (stubbed helper)', () => {
    assert.equal(stubProbe.stubApplied, true, 'the persist stub must actually be bundled');
    // The stub counts across the whole bundle, so the matrix mounts that ran
    // before it are subtracted: the route mount must ask exactly once.
    assert.equal(
      stubProbe.report.scenarios.stubUnknown.stubCalls - stubProbe.report.stubCallsBefore,
      1,
      'exactly one request for the route mount',
    );
    assertNoBanner(stubProbe.report.scenarios.stubUnknown.facts, 'unknown result');
    assertNoSideEffects(stubProbe.report.scenarios.stubUnknown, 'unknown result');
  });
});

describe('AC-F02-9 — persistence is requested once per mount, across re-renders', () => {
  const unstable = prod.unstableIdentity;

  it('one persist call after mount, still one after two parent re-renders', () => {
    assert.equal(unstable.callsAfterMount, 1, 'one request on mount');
    assert.equal(unstable.callsAfterFirst, 1, 'a re-render must not re-request');
    assert.equal(unstable.callsAfterSecond, 1, 'a second re-render must not re-request');
  });

  it('the unstable manager identity really changed under the component (bite control)', () => {
    assert.ok(
      unstable.managerCreations >= 1,
      'the getter must have handed out at least one fresh manager',
    );
  });

  it('the banner state stays stable across re-renders', () => {
    for (const [label, regions] of [
      ['mount', unstable.statusRegionsAfterMount],
      ['first re-render', unstable.statusRegionsAfterFirst],
      ['second re-render', unstable.statusRegionsAfterSecond],
    ]) {
      assert.equal(regions.length, 1, `${label}: exactly one banner`);
      assert.equal(regions[0].text, BANNER_TEXT, `${label}: same fixed text`);
    }
  });

  it('the re-render clicks succeeded and produced no side effects', () => {
    assert.equal(unstable.firstClick.found, true);
    assert.equal(unstable.firstClick.error, null);
    assert.equal(unstable.secondClick.found, true);
    assert.equal(unstable.secondClick.error, null);
    assertNoSideEffects(unstable, 'unstable identity');
  });
});

describe('AC-F02-10 — the route tree keeps the existing Settings contract', () => {
  const route = prod.routeDenied;

  it('/settings with a denial keeps one h1, the seven-link nav and the real Settings copy', () => {
    assert.deepEqual(route.facts.h1, ['Settings']);
    // Phase 11 F02 re-pin (DR-136 B, QA-only exact/stricter): h1 + Storage, AI coach
    // and Demo data section headings.
    assert.equal(route.facts.headingCount, 4);
    assert.equal(route.facts.mainCount, 1);
    assert.equal(route.facts.headerCount, 1);
    assert.equal(route.facts.navCount, 1);
    assertRealSettingsCopy(route.facts, 'route /settings');
    assertNav(route.facts, '/settings', 'Settings');
  });

  it('/settings renders the banner inside <main> and adds no link or input', () => {
    assertSingleBanner(route.facts, '/settings', { insideMain: true });
    assert.equal(route.facts.statusRegions[0].inMain, true);
    assert.deepEqual(
      route.facts.buttons.map((button) => button.text),
      ['Retry', 'Load demo data'],
      'the real Settings screen renders its resource Retry control plus Load demo data',
    );
    assert.deepEqual(route.facts.testIds, []);
    assert.equal(route.facts.forms, 0);
    assert.equal(route.facts.inputs, 0);
    assert.deepEqual(
      route.facts.anchors,
      ['/', '/plan', '/trends', '/advice', '/strength', '/fitness', '/settings'],
      'only the seven primary nav links are rendered',
    );
  });

  it('/settings requests persistence once and stays silent', () => {
    assert.equal(route.persistCalls, 1);
    assertNoSideEffects(route, '/settings');
  });

  it('another route (/plan) never renders the banner and never asks for persistence', () => {
    assertNoBanner(prod.routeOther.facts, '/plan');
    assert.equal(prod.routeOther.persistCalls, 0, 'only Settings requests persistence');
    assert.deepEqual(prod.routeOther.facts.h1, ['Plan']);
    assertNav(prod.routeOther.facts, '/plan', 'Plan');
    assertNoSideEffects(prod.routeOther, '/plan');
  });

  it('with DEV true the demo-stub button sits beside the real Settings controls', () => {
    const devFacts = dev.devTrueDenied.facts;

    assertSingleBanner(devFacts, 'DEV true denied', { insideMain: true });
    assert.deepEqual(
      devFacts.buttons.map((button) => button.text),
      ['Retry', 'Load demo data', 'Load demo profile'],
      'the real Settings resource Retry, the shipped F02 Load demo data button and the pre-existing DEV stub button',
    );
    // Phase 11 F02 re-pin (DR-136 B, QA-only exact/stricter): h1 + Storage, AI coach
    // and Demo data section headings.
    assert.equal(devFacts.headingCount, 4);
    assertRealSettingsCopy(devFacts, 'DEV true denied');
    assert.deepEqual(devFacts.h1, ['Settings']);
    assertNav(devFacts, 'DEV true denied', 'Settings');
    assert.equal(dev.devTrueDenied.persistCalls, 1);
    assertNoSideEffects(dev.devTrueDenied, 'DEV true denied');
  });

  it('no scenario in either bundle logs, fetches or writes storage', () => {
    for (const [label, scenario] of Object.entries({ ...prod, ...dev })) {
      assertNoSideEffects(scenario, label);
    }
    assert.deepEqual(prodProbe.report.problems, [], 'no unhandled error in the prod bundle');
    assert.deepEqual(devProbe.report.problems, [], 'no unhandled error in the dev bundle');
    assert.deepEqual(prodProbe.report.consoleCalls, []);
    assert.deepEqual(devProbe.report.consoleCalls, []);
  });

  it('the probe reports the DEV flag it was bundled with', () => {
    assert.equal(prodProbe.report.envDev, false);
    assert.equal(devProbe.report.envDev, true);
  });
});
