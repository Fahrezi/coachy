/**
 * F03 — Web app shell: route tree, nav shell and render hygiene.
 *
 * Renders the real `apps/web/src/App.tsx` route tree inside
 * `<MemoryRouter initialEntries={[path]}>` with jsdom (AC-F03-1 shape) and
 * asserts the feature card contract:
 *  - AC-F03-1 / REQ-F03-5: `/`, `/plan`, `/reviews`, `/settings` render their h1
 *    and the matching nav link carries `aria-current="page"`.
 *  - AC-F03-2: unknown paths render `Not found` and keep the nav.
 *  - AC-F03-3 / REQ-F03-6: exactly four nav links, contract labels/hrefs/order,
 *    header with `Running Coach`, content wrapped in `<main>`.
 *  - AC-F03-4 / REQ-F03-7: exactly one `<h1>` per page, `<main>` present.
 *  - AC-F03-10: no console output during render.
 *
 * Run: node --test --test-concurrency=1 tests/f03/*.test.mjs
 */
import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';
import { NAV_LINKS, NOT_FOUND, ROUTES, runDomProbe } from './helpers.mjs';

let probe;

function scenario(name) {
  const facts = probe?.report?.scenarios?.[name];
  assert.ok(facts, `DOM probe did not produce scenario "${name}"`);
  return facts;
}

describe('F03 routes, AppShell and render hygiene (AC-F03-1/2/3/4/10)', () => {
  before(() => {
    probe = runDomProbe();
  });

  for (const route of ROUTES) {
    it(`AC-F03-1: ${route.path} renders h1 "${route.title}" inside a single <main>`, () => {
      const facts = scenario(`route:${route.path}`);
      assert.deepEqual(facts.h1, [route.title], `${route.path} must render exactly one h1`);
      assert.equal(facts.mainCount, 1, `${route.path} must render exactly one <main>`);
      assert.equal(facts.h1InMain, true, `${route.path} page h1 must sit inside <main>`);
    });

    it(`AC-F03-1: ${route.path} marks only the "${route.label}" nav link aria-current="page"`, () => {
      const facts = scenario(`route:${route.path}`);
      assert.equal(facts.navLinks.length, 4, 'nav must expose exactly four links');
      const active = facts.navLinks.filter((link) => link.ariaCurrent === 'page');
      assert.equal(
        active.length,
        1,
        `${route.path} must mark exactly one link aria-current="page": ${JSON.stringify(
          facts.navLinks.map((link) => [link.text, link.ariaCurrent]),
        )}`,
      );
      assert.equal(active[0].text, route.label, `${route.path} active link label`);
      assert.equal(active[0].href, route.path, `${route.path} active link href`);
    });
  }

  it('AC-F03-3: nav has exactly four links with contract labels, hrefs and order on every page', () => {
    for (const routePath of ['/', '/plan', '/reviews', '/settings', NOT_FOUND.path]) {
      const facts = scenario(`route:${routePath}`);
      assert.equal(facts.navCount, 1, `${routePath} must render exactly one <nav>`);
      const actual = facts.navLinks.map((link) => ({ label: link.text, href: link.href }));
      assert.deepEqual(actual, NAV_LINKS, `${routePath} nav links must match the contract`);
      assert.deepEqual(
        facts.allHrefs,
        NAV_LINKS.map((link) => link.href),
        `${routePath} must not render links other than the four nav entries`,
      );
    }
  });

  it('REQ-F03-6: every page shows the Running Coach header with the nav outside <main>', () => {
    for (const routePath of ['/', '/plan', '/reviews', '/settings', NOT_FOUND.path]) {
      const facts = scenario(`route:${routePath}`);
      assert.equal(facts.headerCount, 1, `${routePath} must render exactly one <header>`);
      assert.match(
        facts.headerText.join(' '),
        /Running Coach/,
        `${routePath} header must name the app Running Coach`,
      );
      for (const link of facts.navLinks) {
        assert.equal(link.inMain, false, `${routePath} nav must not be nested inside <main>`);
      }
    }
  });

  it('REQ-F03-6: AppShell renders header, four nav links and wraps children in exactly one <main>', () => {
    const facts = scenario('shell-direct');
    assert.equal(facts.headerCount, 1);
    assert.match(facts.headerText.join(' '), /Running Coach/);
    assert.deepEqual(
      facts.navLinks.map((link) => ({ label: link.text, href: link.href })),
      NAV_LINKS,
    );
    assert.equal(facts.mainCount, 1, 'AppShell must render exactly one <main>');
    assert.equal(facts.probeChildInMain, true, 'AppShell must wrap its children in <main>');
    assert.match(facts.probeChildText, /probe child content/);
    assert.equal(
      facts.navLinks.every((link) => link.inMain === false),
      true,
      'AppShell nav must not be nested inside <main>',
    );
  });

  it('AC-F03-2: /nope renders h1 "Not found" and still shows the nav', () => {
    const facts = scenario(`route:${NOT_FOUND.path}`);
    assert.deepEqual(facts.h1, ['Not found']);
    assert.equal(facts.mainCount, 1);
    assert.equal(facts.navLinks.length, 4);
    assert.deepEqual(
      facts.navLinks.map((link) => ({ label: link.text, href: link.href })),
      NAV_LINKS,
    );
  });

  it('AC-F03-2 boundary: unknown path marks no nav link as the current page', () => {
    const facts = scenario(`route:${NOT_FOUND.path}`);
    const active = facts.navLinks.filter((link) => link.ariaCurrent === 'page');
    assert.deepEqual(
      active.map((link) => link.text),
      [],
      'an unknown route must not claim a nav destination is active',
    );
  });

  it('boundaries: trailing-slash, nested and wrong-case paths render without crashing', () => {
    const expected = {
      '/plan/': { hinted: '/plan', allowed: ['Plan', 'Not found'] },
      '/settings/': { hinted: '/settings', allowed: ['Settings', 'Not found'] },
      '/plan/extra': { hinted: '/plan', allowed: ['Plan', 'Not found'] },
      '/nope/deeper': { hinted: '/nope', allowed: ['Not found'] },
      '/PLAN': { hinted: '/PLAN', allowed: ['Plan', 'Not found'] },
    };
    for (const [routePath, rule] of Object.entries(expected)) {
      const facts = scenario(`route:${routePath}`);
      assert.equal(
        facts.h1.length,
        1,
        `${routePath} must render exactly one h1, got ${JSON.stringify(facts.h1)}`,
      );
      assert.ok(
        rule.allowed.includes(facts.h1[0]),
        `${routePath} rendered "${facts.h1[0]}", expected one of ${rule.allowed.join(', ')}`,
      );
      assert.equal(facts.mainCount, 1, `${routePath} must still render <main>`);
      assert.equal(facts.navLinks.length, 4, `${routePath} must still render the four nav links`);
    }
  });

  it('AC-F03-1 boundary: a nested unknown path that renders Not found marks no nav link current', () => {
    for (const routePath of ['/nope/deeper', '/plan/extra']) {
      const facts = scenario(`route:${routePath}`);
      assert.deepEqual(facts.h1, ['Not found'], `${routePath} must render the Not found page`);
      const active = facts.navLinks
        .filter((link) => link.ariaCurrent === 'page')
        .map((link) => link.text);
      assert.deepEqual(
        active,
        [],
        `${routePath} renders Not found but marks ${active.join(', ')} as aria-current="page"`,
      );
    }
  });

  it('REQ-F03-7 / AC-F04-9: placeholder pages say "later phase" and /reviews states its live copy', () => {
    for (const route of ROUTES.filter((entry) => entry.path !== '/reviews')) {
      const facts = scenario(`route:${route.path}`);
      const mainText = facts.mainText.join(' ');
      assert.ok(
        mainText.length > route.title.length + 10,
        `${route.path} must render placeholder copy beyond the title, got "${mainText}"`,
      );
      assert.match(
        mainText,
        /later phase/i,
        `${route.path} placeholder copy must say the feature arrives in a later phase, got "${mainText}"`,
      );
    }
    const reviewsFacts = scenario('route:/reviews');
    const reviewsMainText = reviewsFacts.mainText.join(' ');
    assert.ok(
      reviewsMainText.length > 'Reviews'.length + 10,
      `/reviews must render copy beyond the title, got "${reviewsMainText}"`,
    );
    assert.match(
      reviewsMainText,
      /Your run reviews stay on this device\. Nothing is uploaded\./,
      `/reviews must render the accurate intro copy, got "${reviewsMainText}"`,
    );
    assert.doesNotMatch(
      reviewsMainText,
      /later phase/i,
      `AC-F04-9: /reviews must not claim the feature arrives in a later phase, got "${reviewsMainText}"`,
    );
    assert.doesNotMatch(
      reviewsMainText,
      /strength reviews? (?:arrive|are coming)/i,
      `DR-92 A: /reviews must not keep the stale strength placeholder sentence, got "${reviewsMainText}"`,
    );
    const notFoundText = scenario(`route:${NOT_FOUND.path}`).mainText.join(' ');
    assert.ok(
      notFoundText.length > 'Not found'.length + 10,
      `Not found page must render explanatory copy, got "${notFoundText}"`,
    );
  });

  it('REQ-F03-4: default export App renders the route tree inside a BrowserRouter', () => {
    const facts = scenario('app-default');
    assert.deepEqual(facts.h1, ['Home']);
    assert.equal(facts.mainCount, 1);
    assert.equal(facts.navLinks.length, 4);
    assert.deepEqual(
      facts.navLinks.filter((link) => link.ariaCurrent === 'page').map((link) => link.text),
      ['Home'],
    );
  });

  it('AC-F03-10: rendering every route produces no console output', () => {
    assert.deepEqual(
      probe.report.consoleCalls,
      [],
      `console output during render: ${JSON.stringify(probe.report.consoleCalls)}`,
    );
    for (const [name, facts] of Object.entries(probe.report.scenarios)) {
      assert.deepEqual(facts.consoleCalls, [], `scenario ${name} logged to the console`);
    }
  });

  it('security/XSS: a markup payload in the route path renders Not found as text only', () => {
    const facts = scenario('route:/<img src=x onerror=alert(1)>');
    assert.deepEqual(facts.h1, ['Not found']);
    assert.equal(facts.dangerousElements.img, 0, 'route path must not become an <img> element');
    assert.equal(facts.dangerousElements.script, 0, 'route path must not become a <script>');
    assert.deepEqual(facts.handlerAttributes, [], 'route path must not inject event handlers');
    assert.equal(facts.navLinks.length, 4);
    assert.deepEqual(
      facts.navLinks.map((link) => ({ label: link.text, href: link.href })),
      NAV_LINKS,
    );
  });

  it('boundary: an oversized unknown path renders Not found with the nav intact', () => {
    const longPath = `/${'a'.repeat(2000)}`;
    const facts = scenario(`route:${longPath}`);
    assert.deepEqual(facts.h1, ['Not found']);
    assert.equal(facts.mainCount, 1);
    assert.equal(facts.navLinks.length, 4);
  });

  it('security/XSS: rendered shell contains no script, iframe, object, embed, img or inline handlers', () => {
    for (const [name, facts] of Object.entries(probe.report.scenarios)) {
      assert.equal(facts.dangerousElements.script, 0, `${name} rendered a <script> element`);
      assert.equal(facts.dangerousElements.iframe, 0, `${name} rendered an <iframe> element`);
      assert.equal(facts.dangerousElements.object, 0, `${name} rendered an <object> element`);
      assert.equal(facts.dangerousElements.embed, 0, `${name} rendered an <embed> element`);
      assert.equal(facts.dangerousElements.img, 0, `${name} rendered an <img> element`);
      assert.deepEqual(
        facts.handlerAttributes,
        [],
        `${name} rendered inline event handler attributes`,
      );
    }
  });

  it('REQ-F03-11 privacy: rendering touches no network beyond the Home health probe and no web storage', () => {
    // QA adaptation (F04 verification): REQ-F04-5 makes Home call
    // `fetchHealth()` on mount, so "zero network" is no longer the contract.
    // The probe renders the route tree twice for Home (`/` and the default
    // `App`), so the only permitted entries are those two same-origin
    // `/api/health` requests. Everything else stays forbidden: no other
    // endpoint, no origin, no XHR/WebSocket/EventSource, no storage.
    assert.deepEqual(
      probe.report.privacy.networkCalls,
      ['fetch:/api/health', 'fetch:/api/health'],
      'render may only issue the same-origin /api/health request from Home',
    );
    assert.deepEqual(probe.report.privacy.storageCalls, [], 'render must not touch web storage');
  });
});
