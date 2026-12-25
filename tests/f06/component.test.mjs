/**
 * F06 — Dev-only "Load demo profile" stub: behavioral acceptance tests.
 *
 * Executes the real `apps/web/src/dev/LoadDemoProfileStub.tsx` and the real
 * Settings route tree under jsdom through an esbuild probe with a controlled
 * `import.meta.env.DEV`:
 *   - AC-F06-1: DEV true Settings renders the button; no confirmation before click
 *   - AC-F06-2: click writes localStorage['coach.dev.demoProfileStub'] = '1' and
 *               shows the exact confirmation text
 *   - AC-F06-3: second click is idempotent (value '1', one confirmation)
 *   - AC-F06-4: DEV false renders no button, no marker, no confirmation
 *   - AC-F06-6: no console.*, no fetch/XHR
 *   - AC-F06-7: Settings h1/nav/active state unchanged
 *   - REQ-F06-5/6/7 boundaries, failure mode, XSS, privacy
 *
 * Run: node --test tests/f06/*.test.mjs
 */
import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';
import {
  BUTTON_LABEL,
  CONFIRMATION_TEXT,
  MARKER_KEY,
  MARKER_VALUE,
  runF06Probe,
} from './helpers.mjs';

const NAV = [
  { label: 'Home', href: '/' },
  { label: 'Plan', href: '/plan' },
  { label: 'Trends', href: '/trends' },
  { label: 'Advice', href: '/advice' },
  { label: 'Strength', href: '/strength' },
  { label: 'Fitness', href: '/fitness' },
  { label: 'Settings', href: '/settings' },
];

const REAL_SETTINGS_COPY = 'AI coach is not part of this build.';
const REAL_SETTINGS_DATA_LINE = 'Your training data is stored only in this browser on this device.';

let devProbe;
let prodProbe;

function countOccurrences(text, needle) {
  if (!needle) return 0;
  return text.split(needle).length - 1;
}

function normalized(text) {
  return String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim();
}

function storageMethods(storageCalls) {
  return storageCalls.map((entry) => entry.split(':')[0]);
}

function assertNoConsoleOrNetwork(calls, label) {
  assert.deepEqual(calls.consoleCalls ?? [], [], `${label} logged to the console`);
  assert.deepEqual(calls.networkCalls ?? [], [], `${label} performed a network request`);
  assert.deepEqual(calls.problems ?? [], [], `${label} raised an unhandled error`);
}

describe('F06 probe runs against the real source', () => {
  before(() => {
    devProbe = runF06Probe({ dev: true });
    prodProbe = runF06Probe({ dev: false });
  });

  it('probe reports the expected DEV flag for each bundle', () => {
    assert.equal(devProbe.report.envDev, true, 'DEV=true probe must report envDev true');
    assert.equal(prodProbe.report.envDev, false, 'DEV=false probe must report envDev false');
  });
});

describe('REQ-F06-1 / AC-F06-1: DEV true renders the button and no confirmation before click', () => {
  before(() => {
    devProbe = runF06Probe({ dev: true });
  });

  it('direct component default export renders exactly one button labelled "Load demo profile"', () => {
    const { initial } = devProbe.report.direct;
    assert.equal(initial.buttons.length, 1, 'component must render exactly one button');
    assert.equal(initial.buttons[0].text, BUTTON_LABEL, 'button label must be exact');
    assert.equal(initial.buttons[0].type, 'button', 'button should be an explicit type="button"');
    assert.equal(
      normalized(initial.text),
      BUTTON_LABEL,
      'before click the component must show nothing else (no fake data)',
    );
    assert.equal(
      initial.text.includes(CONFIRMATION_TEXT),
      false,
      'confirmation text must not render before the click',
    );
  });

  it('render does not touch storage, network or console', () => {
    const { initial, initialSnapshot, initialCalls } = devProbe.report.direct;
    assert.ok(initial, 'initial render facts missing');
    assert.deepEqual(initialSnapshot.keys, [], 'render must not write the marker');
    assert.deepEqual(initialCalls.storageCalls, [], 'render must not access storage');
    assert.deepEqual(initialCalls.networkCalls, [], 'render must not call the network');
    assert.deepEqual(initialCalls.consoleCalls, [], 'render must not log');
    assert.deepEqual(initialCalls.problems, []);
  });

  it('Settings at /settings in DEV true shows the stub button and no confirmation first', () => {
    const { initial } = devProbe.report.settings;
    const stubButtons = initial.buttons.filter((button) => button.text === BUTTON_LABEL);
    assert.equal(stubButtons.length, 1, 'Settings must render exactly one stub button in DEV');
    assert.equal(initial.stubButtonIndex >= 0, true, 'stub button not found');
    assert.equal(
      initial.mainText.includes(CONFIRMATION_TEXT),
      false,
      'confirmation text must not render before the click in Settings',
    );
    assert.equal(initial.stubButtonClass.length > 0, true, 'stub button should carry a class');
  });
});

describe('REQ-F06-2 / AC-F06-2: click writes the exact marker and shows exact confirmation', () => {
  before(() => {
    devProbe = runF06Probe({ dev: true });
  });

  it('writes localStorage["coach.dev.demoProfileStub"] = "1" exactly once on click', () => {
    const { firstClick, afterFirstSnapshot, firstCalls } = devProbe.report.direct;
    assert.equal(firstClick.found, true, 'stub button must be clickable');
    assert.equal(firstClick.error, null, `click threw: ${firstClick.error}`);
    assert.equal(afterFirstSnapshot.length, 1, 'click must write exactly one key');
    assert.deepEqual(afterFirstSnapshot.keys, [MARKER_KEY], 'marker key must be exact');
    assert.equal(afterFirstSnapshot.values[MARKER_KEY], MARKER_VALUE, 'marker value must be "1"');
    assert.deepEqual(firstCalls.storageCalls, [`localStorage.setItem:${MARKER_KEY}`]);
  });

  it('renders the exact confirmation text after the click', () => {
    const { afterFirst } = devProbe.report.direct;
    assert.ok(
      afterFirst.text.includes(CONFIRMATION_TEXT),
      `confirmation text missing; got: ${afterFirst.text}`,
    );
    assert.equal(
      countOccurrences(afterFirst.text, CONFIRMATION_TEXT),
      1,
      'confirmation text must appear exactly once',
    );
    assert.equal(
      countOccurrences(normalized(afterFirst.text), CONFIRMATION_TEXT),
      1,
      'normalized confirmation text must appear exactly once',
    );
    const remaining = normalized(afterFirst.text)
      .replace(CONFIRMATION_TEXT, '')
      .replace(BUTTON_LABEL, '')
      .trim();
    assert.equal(remaining, '', `component rendered unexpected text: "${remaining}"`);
  });

  it('Settings click writes the same marker and shows the exact confirmation text', () => {
    const { firstClick, afterFirst, afterFirstSnapshot, firstCalls } = devProbe.report.settings;
    assert.equal(firstClick.found, true, 'Settings stub button must be clickable');
    assert.equal(firstClick.error, null, `click threw: ${firstClick.error}`);
    assert.deepEqual(afterFirstSnapshot.keys, [MARKER_KEY]);
    assert.equal(afterFirstSnapshot.values[MARKER_KEY], MARKER_VALUE);
    assert.deepEqual(firstCalls.storageCalls, [`localStorage.setItem:${MARKER_KEY}`]);
    assert.equal(
      countOccurrences(afterFirst.mainText, CONFIRMATION_TEXT),
      1,
      'Settings must show the confirmation exactly once',
    );
    assert.deepEqual(firstCalls.networkCalls, [], 'click must not call the network');
    assert.deepEqual(firstCalls.consoleCalls, [], 'click must not log');
  });
});

describe('REQ-F06-2 / AC-F06-3: repeated clicks are idempotent', () => {
  before(() => {
    devProbe = runF06Probe({ dev: true });
  });

  it('second direct click keeps value "1" and shows the confirmation once', () => {
    const { afterSecond, afterSecondSnapshot, secondCalls } = devProbe.report.direct;
    assert.equal(afterSecondSnapshot.keys.length, 1, 'second click must not add keys');
    assert.deepEqual(afterSecondSnapshot.keys, [MARKER_KEY]);
    assert.equal(afterSecondSnapshot.values[MARKER_KEY], MARKER_VALUE);
    assert.equal(
      countOccurrences(afterSecond.text, CONFIRMATION_TEXT),
      1,
      'second click must not duplicate the confirmation text',
    );
    assert.equal(afterSecond.buttons.length, 1, 'button must stay rendered once');
    assert.deepEqual(
      secondCalls.storageCalls,
      [`localStorage.setItem:${MARKER_KEY}`, `localStorage.setItem:${MARKER_KEY}`],
      'each click may only call setItem with the single key',
    );
  });

  it('second Settings click keeps value "1" and shows the confirmation once', () => {
    const { afterSecond, afterSecondSnapshot, secondCalls } = devProbe.report.settings;
    assert.deepEqual(afterSecondSnapshot.keys, [MARKER_KEY]);
    assert.equal(afterSecondSnapshot.values[MARKER_KEY], MARKER_VALUE);
    assert.equal(countOccurrences(afterSecond.mainText, CONFIRMATION_TEXT), 1);
    assert.equal(
      secondCalls.storageCalls.every((entry) => entry === `localStorage.setItem:${MARKER_KEY}`),
      true,
      `unexpected storage calls: ${JSON.stringify(secondCalls.storageCalls)}`,
    );
  });
});

describe('REQ-F06-2 boundary: pre-existing marker value and storage never read', () => {
  before(() => {
    devProbe = runF06Probe({ dev: true });
  });

  it('localStorage already holding "1" behaves the same and render does not read it', () => {
    const {
      preSnapshot,
      initial,
      initialSnapshot,
      initialCalls,
      click,
      after,
      afterSnapshot,
      afterCalls,
      finalCalls,
    } = devProbe.report.directPreloaded;

    assert.deepEqual(preSnapshot.keys, [MARKER_KEY]);
    assert.equal(preSnapshot.values[MARKER_KEY], MARKER_VALUE);

    assert.equal(
      initial.text.includes(CONFIRMATION_TEXT),
      false,
      'pre-existing marker must not show confirmation before click',
    );
    assert.deepEqual(initialSnapshot.values[MARKER_KEY], MARKER_VALUE);
    assert.deepEqual(initialCalls.storageCalls, [], 'render must not read or parse localStorage');

    assert.equal(click.found, true);
    assert.equal(click.error, null);
    assert.deepEqual(afterSnapshot.keys, [MARKER_KEY], 'pre-existing key must stay single');
    assert.equal(afterSnapshot.values[MARKER_KEY], MARKER_VALUE);
    assert.equal(countOccurrences(after.text, CONFIRMATION_TEXT), 1);
    assert.deepEqual(afterCalls.storageCalls, [`localStorage.setItem:${MARKER_KEY}`]);

    for (const entry of finalCalls.storageCalls) {
      assert.equal(
        /localStorage\.(?:getItem|removeItem|clear|key)/.test(entry),
        false,
        `stub must never read or clear storage, saw ${entry}`,
      );
      assert.equal(
        /^sessionStorage\./.test(entry),
        false,
        `stub must not touch sessionStorage, saw ${entry}`,
      );
    }
    assert.deepEqual(
      storageMethods(finalCalls.storageCalls),
      ['localStorage.setItem'],
      'only setItem may be called',
    );
  });
});

describe('failure mode: localStorage.setItem throwing must not crash', () => {
  before(() => {
    devProbe = runF06Probe({ dev: true });
  });

  it('quota/privacy-mode throw is caught, no raw error text, page still renders', () => {
    const { overrideApplied, mountError, initial, click, after, calls } =
      devProbe.report.directStorageFailure;
    assert.equal(overrideApplied, true, 'could not install the throwing storage double');
    assert.equal(mountError, null, `render threw with failing storage: ${mountError}`);
    assert.ok(initial, 'initial render facts missing');
    assert.equal(initial.buttons.length, 1, 'button must render even when storage is unavailable');

    assert.ok(after, 'after-click render facts missing');
    assert.equal(click.found, true, 'button must still be clickable');
    assert.equal(click.error, null, `click threw out of the handler: ${click.error}`);
    assert.equal(after.buttons.length, 1, 'page must still render the button after the failure');

    const rawErrorPattern = /SENTINEL_STORAGE_FAILURE|QuotaExceeded|SecurityError|Error:/;
    assert.equal(
      rawErrorPattern.test(after.text),
      false,
      `component leaked raw error text: ${after.text}`,
    );
    assert.deepEqual(calls.problems, [], 'storage failure raised an unhandled error');
    assert.deepEqual(calls.consoleCalls, [], 'storage failure must not log to the console');
    assert.deepEqual(calls.networkCalls, [], 'storage failure must not call the network');
    assert.equal(
      calls.storageCalls.some((entry) => entry.startsWith('failingLocalStorage.setItem')),
      true,
      `failure path must attempt setItem against the failing storage: ${JSON.stringify(
        calls.storageCalls,
      )}`,
    );
    assert.equal(
      calls.storageCalls.every(
        (entry) =>
          entry.startsWith('failingLocalStorage.setItem') ||
          entry.startsWith('localStorage.setItem'),
      ),
      true,
      `unexpected storage calls during failure: ${JSON.stringify(calls.storageCalls)}`,
    );
    assert.equal(
      calls.storageCalls.some((entry) => /getItem|removeItem|clear|\.key/.test(entry)),
      false,
      `failure path must not read or clear storage: ${JSON.stringify(calls.storageCalls)}`,
    );
  });
});

describe('AC-F06-4 / REQ-F06-3: DEV false does not render the stub', () => {
  before(() => {
    prodProbe = runF06Probe({ dev: false });
  });

  it('Settings renders no stub button, no marker, no confirmation when DEV is false', () => {
    const { initial, initialSnapshot, initialCalls, firstClick, afterSecondSnapshot } =
      prodProbe.report.settings;
    // Phase 09 F01 QA-only re-pin (DR-111 C, pre-authorized placeholder pin,
    // exact): the real Settings screen replaces the placeholder and renders its
    // own resource controls in prod; the F06 guarantee is that no *stub* button,
    // marker or confirmation appears when DEV is false.
    assert.equal(
      initial.buttons.filter((button) => button.text === BUTTON_LABEL).length,
      0,
      'DEV false must render zero stub buttons',
    );
    assert.equal(initial.stubButtonIndex, -1, 'stub button must not exist in DEV false');
    assert.equal(
      initial.mainText.includes(BUTTON_LABEL),
      false,
      'stub label must not appear when DEV is false',
    );
    assert.equal(
      initial.mainText.includes(CONFIRMATION_TEXT),
      false,
      'confirmation text must not appear when DEV is false',
    );
    assert.deepEqual(initialSnapshot.keys, [], 'DEV false must not write the marker');
    assert.deepEqual(initialCalls.storageCalls, [], 'DEV false must not touch storage');
    assert.deepEqual(initialCalls.networkCalls, [], 'DEV false must not call the network');
    assert.deepEqual(initialCalls.consoleCalls, [], 'DEV false must not log');
    assert.equal(firstClick.found, false, 'no stub button to click in DEV false');
    assert.deepEqual(afterSecondSnapshot.keys, []);
  });

  it('DEV false keeps the Settings h1, real copy and seven-link nav intact', () => {
    const { initial } = prodProbe.report.settings;
    assert.deepEqual(initial.h1, ['Settings']);
    assert.equal(initial.mainCount, 1);
    assert.equal(initial.navLinks.length, 7);
    assert.deepEqual(
      initial.navLinks.filter((link) => link.ariaCurrent === 'page').map((link) => link.text),
      ['Settings'],
    );
    assert.equal(initial.mainText.includes(REAL_SETTINGS_COPY), true, 'real Settings copy');
    assert.equal(initial.mainText.includes(REAL_SETTINGS_DATA_LINE), true, 'data-location line');
    assert.equal(/later phase/i.test(initial.mainText), false, 'placeholder copy is gone');
  });
});

describe('REQ-F06-5 / AC-F06-6: no network, no console, no fake training data', () => {
  before(() => {
    devProbe = runF06Probe({ dev: true });
    prodProbe = runF06Probe({ dev: false });
  });

  it('every F06 scenario produces no console output and no fetch/XHR', () => {
    assertNoConsoleOrNetwork(devProbe.report.direct.finalCalls, 'direct component');
    assertNoConsoleOrNetwork(devProbe.report.directPreloaded.finalCalls, 'preloaded component');
    assertNoConsoleOrNetwork(devProbe.report.directStorageFailure.calls, 'storage failure');
    assertNoConsoleOrNetwork(devProbe.report.settings.finalCalls, 'Settings DEV true');
    assertNoConsoleOrNetwork(prodProbe.report.settings.finalCalls, 'Settings DEV false');
    for (const [routePath, entry] of Object.entries(devProbe.report.routes)) {
      assertNoConsoleOrNetwork(entry.calls, `route ${routePath}`);
    }
  });

  it('the stub renders only the label and confirmation, no training/health fields', () => {
    const { afterFirst } = devProbe.report.direct;
    assert.equal(/health/i.test(afterFirst.text), false, 'stub text must not mention health');
    assert.equal(
      /\d+\s*(?:km|mi|bpm|min|kg|kcal|steps|hours)/i.test(afterFirst.text),
      false,
      'stub text must not show fake training numbers',
    );
    assert.equal(/api[\s/]/i.test(afterFirst.text), false, 'stub text must not mention API data');
  });

  it('renders no dangerous elements or inline handlers (XSS safety)', () => {
    const records = [
      ['direct-initial', devProbe.report.direct.initial],
      ['direct-after', devProbe.report.direct.afterFirst],
      ['settings-dev-initial', devProbe.report.settings.initial],
      ['settings-dev-after', devProbe.report.settings.afterFirst],
      ['settings-prod', prodProbe.report.settings.initial],
      ...Object.entries(devProbe.report.routes).map(([routePath, entry]) => [
        `route:${routePath}`,
        entry.facts,
      ]),
    ];
    for (const [label, facts] of records) {
      assert.deepEqual(facts.handlerAttributes, [], `${label} rendered inline event handlers`);
      assert.equal(facts.dangerousElements.script, 0, `${label} rendered <script>`);
      assert.equal(facts.dangerousElements.iframe, 0, `${label} rendered <iframe>`);
      assert.equal(facts.dangerousElements.object, 0, `${label} rendered <object>`);
      assert.equal(facts.dangerousElements.embed, 0, `${label} rendered <embed>`);
      assert.equal(facts.dangerousElements.img, 0, `${label} rendered <img>`);
    }
  });

  it('privacy: only the single dev marker is written and nothing is sent to a server', () => {
    const { afterSecondSnapshot, finalCalls } = devProbe.report.direct;
    assert.deepEqual(afterSecondSnapshot.keys, [MARKER_KEY]);
    assert.equal(afterSecondSnapshot.length, 1);
    assert.equal(finalCalls.networkCalls.length, 0);
    for (const entry of finalCalls.storageCalls) {
      assert.equal(entry.startsWith('localStorage.'), true, `non-local storage call: ${entry}`);
    }
  });
});

describe('REQ-F06-6 / AC-F06-7: Settings page structure and stub placement', () => {
  before(() => {
    devProbe = runF06Probe({ dev: true });
  });

  it('Settings keeps exactly one h1 "Settings" and the seven-link nav/active state', () => {
    for (const phase of ['initial', 'afterFirst', 'afterSecond']) {
      const facts = devProbe.report.settings[phase];
      assert.deepEqual(facts.h1, ['Settings'], `${phase}: h1 must be exactly Settings`);
      // DR-136 B (QA-only exact re-pin, B-11-04): F02 adds the "Demo data" <h2> section.
      assert.equal(
        facts.headingCount,
        4,
        `${phase}: h1 + Storage + AI + Demo data section headings`,
      );
      assert.equal(facts.mainCount, 1, `${phase}: one <main>`);
      assert.equal(facts.navCount, 1);
      assert.equal(facts.headerCount, 1);
      assert.deepEqual(
        facts.navLinks.map((link) => ({ label: link.text, href: link.href })),
        NAV,
        `${phase}: nav links unchanged`,
      );
      const active = facts.navLinks.filter((link) => link.ariaCurrent === 'page');
      assert.equal(active.length, 1, `${phase}: one active link`);
      assert.equal(active[0].text, 'Settings');
      assert.equal(active[0].href, '/settings');
      assert.equal(
        facts.navLinks.every((link) => link.inMain === false),
        true,
        `${phase}: nav stays outside <main>`,
      );
    }
  });

  it('stub renders inside main below the real Settings copy', () => {
    const { initial } = devProbe.report.settings;
    const stubButton = initial.buttons.find((button) => button.text === BUTTON_LABEL);
    assert.ok(stubButton, 'stub button not rendered in Settings');
    assert.equal(stubButton.inMain, true, 'stub button must sit inside <main>');
    assert.match(
      initial.stubButtonBeforeText,
      /AI coach is not part of this build\./,
      `stub must render below the real Settings copy; text before button: "${initial.stubButtonBeforeText}"`,
    );
    assert.equal(
      initial.stubButtonBeforeText.includes(BUTTON_LABEL),
      false,
      'real Settings copy must come before the stub',
    );
    assert.match(initial.mainText, /Settings/, 'Settings heading stays in main');
  });

  it('real Settings copy stays in place after clicking the stub', () => {
    const { initial, afterFirst, afterSecond } = devProbe.report.settings;
    for (const [label, facts] of [
      ['after first click', afterFirst],
      ['after second click', afterSecond],
    ]) {
      assert.equal(
        facts.mainText.includes(REAL_SETTINGS_COPY),
        true,
        `${label}: real Settings copy must remain`,
      );
      assert.ok(
        normalized(facts.mainText).startsWith(
          normalized(initial.mainText).split('Load demo profile')[0],
        ),
        `${label}: real Settings content must not be replaced or reordered`,
      );
    }
  });

  it('other routes (/plan, /reviews, /nope) never render the stub', () => {
    const expectedH1 = { '/plan': 'Plan', '/reviews': 'Reviews', '/nope': 'Not found' };
    for (const [routePath, entry] of Object.entries(devProbe.report.routes)) {
      const facts = entry.facts;
      assert.deepEqual(facts.h1, [expectedH1[routePath]], `${routePath} heading changed`);
      assert.equal(facts.mainCount, 1);
      assert.equal(facts.navLinks.length, 7);
      assert.equal(
        facts.buttons.some((button) => button.text === BUTTON_LABEL),
        false,
        `${routePath} must not render the stub button`,
      );
      assert.equal(facts.text.includes(BUTTON_LABEL), false, `${routePath} leaked stub label`);
      assert.equal(
        facts.text.includes(CONFIRMATION_TEXT),
        false,
        `${routePath} leaked confirmation text`,
      );
      assert.deepEqual(entry.snapshot.keys, [], `${routePath} wrote storage`);
    }
  });
});
