/**
 * F05 — App-shell regression (REQ-F05-10).
 *
 * The PWA work must not change the shell: the seven Phase 09 primary routes
 * still render inside one `<main>` with the seven-link nav, Home still issues
 * exactly one same-origin `/api/health` request, and the render path touches no
 * storage. Reuses the F03 jsdom probe (QA-owned) so the evidence is the real
 * route tree.
 *
 * Phase 09 F01 re-pin (DR-110 D / DR-111 C, QA-owned, exact and stricter): the
 * shared `ROUTES` / `NAV_LINKS` helpers now carry the seven primary routes; the
 * per-route active-link checks are unchanged and the nav link count is pinned to
 * seven instead of four.
 *
 * Run: node --test tests/f05/*.test.mjs
 */
import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';
import { NAV_LINKS, NOT_FOUND, ROUTES, runDomProbe } from '../f03/helpers.mjs';

let probe;

function scenario(name) {
  const facts = probe?.report?.scenarios?.[name];
  assert.ok(facts, `DOM probe did not produce scenario "${name}"`);
  return facts;
}

describe('REQ-F05-10 shell routes keep working with the PWA build', () => {
  before(() => {
    probe = runDomProbe();
  });

  for (const route of ROUTES) {
    it(`${route.path} still renders h1 "${route.title}" and the nav`, () => {
      const facts = scenario(`route:${route.path}`);
      assert.deepEqual(facts.h1, [route.title]);
      assert.equal(facts.mainCount, 1);
      assert.deepEqual(
        facts.navLinks.map((link) => ({ label: link.text, href: link.href })),
        NAV_LINKS,
      );
      const active = facts.navLinks.filter((link) => link.ariaCurrent === 'page');
      assert.equal(active.length, 1);
      assert.equal(active[0].href, route.path);
    });
  }

  it('the not-found route still renders and keeps exactly seven nav links', () => {
    const facts = scenario(`route:${NOT_FOUND.path}`);
    assert.deepEqual(facts.h1, ['Not found']);
    assert.equal(facts.navLinks.length, 7);
  });

  it('Home still issues exactly one same-origin /api/health request per mount', () => {
    assert.deepEqual(
      probe.report.privacy.networkCalls,
      ['fetch:/api/health', 'fetch:/api/health'],
      'the only permitted network call is the same-origin health probe (Home + App render)',
    );
    assert.deepEqual(probe.report.privacy.storageCalls, [], 'render must not touch web storage');
  });

  it('rendering still produces no console output and no dangerous elements', () => {
    assert.deepEqual(probe.report.consoleCalls, []);
    for (const [name, facts] of Object.entries(probe.report.scenarios)) {
      assert.deepEqual(facts.consoleCalls, [], `${name} logged to the console`);
      assert.equal(facts.dangerousElements.script, 0, `${name} rendered a <script>`);
      assert.equal(facts.dangerousElements.iframe, 0, `${name} rendered an <iframe>`);
    }
  });
});
