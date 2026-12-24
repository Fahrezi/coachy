/**
 * F04 — REQ-F04-10 / AC-F04-12 primary nav active state (backlog B-01-06,
 * F03 defect D-01-F03-1).
 *
 * Requirement: the nav marks `aria-current="page"` (and the active styling
 * `bg-slate-900 text-white`) on exactly the link matching the rendered page,
 * and on no link when `Not found` is rendered.
 *   - canonical primary routes `/`, `/plan`, `/trends`, `/advice`, `/strength`,
 *     `/fitness`, `/settings`: matching link current.
 *   - trailing slash `/plan/`, `/trends/`, `/settings/`: page renders and the
 *     matching link stays current.
 *   - case variants `/PLAN`, `/PLAN/`, `/Trends` that render a page: matching
 *     link stays current.
 *   - `/nope`, `/nope/deeper`, `/plan/extra`, `/plan/deep/nested` and every
 *     other path that renders `Not found`: no link current, no active class.
 *   - secondary paths outside the primary nav (`/reviews`, `/onboarding`,
 *     `/activity/:activityId`, `/Reviews`): no link current, no active class.
 *
 * Phase 09 F01 re-pin (DR-110 D / DR-111 C, QA-owned, exact and stricter): the
 * nav is the seven primary links Home, Plan, Trends, Advice, Strength, Fitness,
 * Settings; `/reviews` moved out of the primary nav and is pinned as a
 * secondary path that marks no link current.
 *
 * Run: node --test tests/f04/*.test.mjs
 */
import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';
import { runHomeProbe } from './helpers.mjs';

const NAV = [
  { label: 'Home', href: '/', title: 'Home' },
  { label: 'Plan', href: '/plan', title: 'Plan' },
  { label: 'Trends', href: '/trends', title: 'Trends' },
  { label: 'Advice', href: '/advice', title: 'Advice' },
  { label: 'Strength', href: '/strength', title: 'Strength' },
  { label: 'Fitness', href: '/fitness', title: 'Fitness' },
  { label: 'Settings', href: '/settings', title: 'Settings' },
];

const CANONICAL = {
  '/': 'Home',
  '/plan': 'Plan',
  '/trends': 'Trends',
  '/advice': 'Advice',
  '/strength': 'Strength',
  '/fitness': 'Fitness',
  '/settings': 'Settings',
};
const TRAILING = { '/plan/': 'Plan', '/trends/': 'Trends', '/settings/': 'Settings' };
const CASE_VARIANTS = { '/PLAN': 'Plan', '/PLAN/': 'Plan', '/Trends': 'Trends' };
const NOT_FOUND_PATHS = [
  '/nope',
  '/nope/deeper',
  '/plan/extra',
  '/plan/deep/nested',
  '/reviews/extra',
  '/settings/a/b',
];
const SECONDARY_PATHS = [
  '/reviews',
  '/onboarding',
  '/activity/01J000000000000000000000A1',
  '/Reviews',
];
const ALL_PATHS = [
  ...Object.keys(CANONICAL),
  ...Object.keys(TRAILING),
  ...Object.keys(CASE_VARIANTS),
  ...NOT_FOUND_PATHS,
  ...SECONDARY_PATHS,
];

let probe;
let nav;

function fact(routePath) {
  const entry = nav?.[routePath];
  assert.ok(entry, `home probe did not render path "${routePath}"`);
  return entry;
}

function tokens(className) {
  return String(className ?? '')
    .split(/\s+/)
    .filter(Boolean);
}

function hasActiveClass(link) {
  const set = tokens(link.className);
  return set.includes('bg-slate-900') && set.includes('text-white');
}

function currentLinks(entry) {
  return entry.settled.navLinks.filter((link) => link.ariaCurrent === 'page');
}

function styledLinks(entry) {
  return entry.settled.navLinks.filter(hasActiveClass);
}

function assertNoLinkCurrent(routePath) {
  const entry = fact(routePath);
  assert.deepEqual(
    currentLinks(entry).map((link) => link.text),
    [],
    `${routePath} renders Not found but marks a link aria-current="page"`,
  );
  assert.deepEqual(
    styledLinks(entry).map((link) => link.text),
    [],
    `${routePath} renders Not found but styles a link as active`,
  );
}

function assertCurrentLink(routePath, label) {
  const entry = fact(routePath);
  const current = currentLinks(entry);
  assert.equal(
    current.length,
    1,
    `${routePath} must mark exactly one link aria-current="page", got ${JSON.stringify(
      entry.settled.navLinks.map((link) => [link.text, link.ariaCurrent]),
    )}`,
  );
  assert.equal(current[0].text, label, `${routePath} active link label`);
  assert.equal(
    current[0].href,
    NAV.find((entry_) => entry_.label === label).href,
    `${routePath} active link href`,
  );
  assert.equal(
    hasActiveClass(current[0]),
    true,
    `${routePath} active link must carry bg-slate-900 text-white, got "${current[0].className}"`,
  );
  assert.deepEqual(
    styledLinks(entry).map((link) => link.text),
    [label],
    `${routePath} active styling must appear on the current link only`,
  );
}

describe('REQ-F04-10 nav contract is unchanged', () => {
  before(() => {
    probe = runHomeProbe();
    nav = probe.report.nav;
  });

  it('every path renders one <main> and exactly the seven contracted nav links', () => {
    for (const routePath of ALL_PATHS) {
      const entry = fact(routePath);
      assert.equal(entry.settled.mainCount, 1, `${routePath} must render exactly one <main>`);
      assert.equal(entry.settled.navLinks.length, 7, `${routePath} must render seven nav links`);
      assert.deepEqual(
        entry.settled.navLinks.map((link) => ({ label: link.text, href: link.href })),
        NAV.map((entry_) => ({ label: entry_.label, href: entry_.href })),
        `${routePath} nav labels/hrefs must match the contract`,
      );
      assert.equal(
        entry.settled.navLinks.every((link) => link.inMain === false),
        true,
        `${routePath} nav must stay outside <main>`,
      );
    }
  });
});

describe('REQ-F04-10 canonical routes mark the matching link current', () => {
  before(() => {
    probe = runHomeProbe();
    nav = probe.report.nav;
  });

  for (const [routePath, label] of Object.entries(CANONICAL)) {
    it(`${routePath} renders "${label}" and marks the ${label} link current`, () => {
      assert.deepEqual(fact(routePath).settled.h1, [label], `${routePath} heading`);
      assertCurrentLink(routePath, label);
    });
  }
});

describe('REQ-F04-10 trailing-slash routes keep the highlight', () => {
  before(() => {
    probe = runHomeProbe();
    nav = probe.report.nav;
  });

  for (const [routePath, label] of Object.entries(TRAILING)) {
    it(`${routePath} still renders "${label}" and keeps the ${label} link current`, () => {
      assert.deepEqual(fact(routePath).settled.h1, [label], `${routePath} heading`);
      assertCurrentLink(routePath, label);
    });
  }
});

describe('REQ-F04-10 case variants keep the highlight when a page renders', () => {
  before(() => {
    probe = runHomeProbe();
    nav = probe.report.nav;
  });

  for (const [routePath, label] of Object.entries(CASE_VARIANTS)) {
    it(`${routePath} either renders "${label}" with its link current or renders Not found with no current link`, () => {
      const heading = fact(routePath).settled.h1;
      assert.equal(heading.length, 1, `${routePath} must render exactly one h1`);
      if (heading[0] === 'Not found') {
        assertNoLinkCurrent(routePath);
        return;
      }
      assert.equal(heading[0], label, `${routePath} heading must be "${label}" or "Not found"`);
      assertCurrentLink(routePath, label);
    });
  }
});

describe('REQ-F04-10 Not found renders with no current link and no active class', () => {
  before(() => {
    probe = runHomeProbe();
    nav = probe.report.nav;
  });

  for (const routePath of NOT_FOUND_PATHS) {
    it(`${routePath} renders Not found and marks no nav link current`, () => {
      assert.deepEqual(fact(routePath).settled.h1, ['Not found'], `${routePath} heading`);
      assertNoLinkCurrent(routePath);
    });
  }

  it('no nav link carries aria-current="page" (or any other value) on a Not found path', () => {
    for (const routePath of NOT_FOUND_PATHS) {
      const values = fact(routePath).settled.navLinks.map((link) => link.ariaCurrent);
      assert.deepEqual(
        values.filter((value) => value !== null && value !== 'false'),
        [],
        `${routePath} left aria-current on a nav link: ${JSON.stringify(values)}`,
      );
    }
  });
});

describe('REQ-F04-10 secondary paths outside the primary nav mark no link current', () => {
  before(() => {
    probe = runHomeProbe();
    nav = probe.report.nav;
  });

  for (const routePath of SECONDARY_PATHS) {
    it(`${routePath} renders one heading and marks no nav link current`, () => {
      const entry = fact(routePath);
      assert.equal(entry.settled.h1.length, 1, `${routePath} must render one h1`);
      assertNoLinkCurrent(routePath);
    });
  }
});

describe('REQ-F04-10 active state never leaks between renders', () => {
  before(() => {
    probe = runHomeProbe();
    nav = probe.report.nav;
  });

  it('every path has at most one link with the active styling', () => {
    for (const routePath of ALL_PATHS) {
      const entry = fact(routePath);
      assert.ok(
        styledLinks(entry).length <= 1,
        `${routePath} styled ${styledLinks(entry).length} links as active`,
      );
      assert.equal(
        styledLinks(entry).length,
        currentLinks(entry).length,
        `${routePath} active styling and aria-current disagree: styled=${JSON.stringify(
          styledLinks(entry).map((link) => link.text),
        )} current=${JSON.stringify(currentLinks(entry).map((link) => link.text))}`,
      );
    }
  });

  it('rendering any path logs nothing and leaks no health timer', () => {
    for (const routePath of ALL_PATHS) {
      const entry = fact(routePath);
      assert.deepEqual(entry.consoleCalls, [], `${routePath} logged to the console`);
      assert.equal(entry.timers.leaked, 0, `${routePath} leaked ${entry.timers.leaked} timer(s)`);
    }
  });
});
