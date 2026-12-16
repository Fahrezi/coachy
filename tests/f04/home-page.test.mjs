/**
 * F04 — Home page health states (REQ-F04-5, REQ-F04-8; AC-F04-1..AC-F04-8,
 * AC-F04-10).
 *
 * Renders the real `apps/web/src/App.tsx` route tree at `/` inside
 * `<MemoryRouter>` with jsdom, a controlled `fetch` mock and a controlled
 * clock (tests/f04/probe/home-scenarios.tsx). Contract strings:
 *   pending -> `Checking API…`
 *   ok      -> `API: ok` + service as React text
 *   error   -> `API: unreachable (<reason>)`, reason in the four codes only
 *
 * Run: node --test tests/f04/*.test.mjs
 */
import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';
import { runHomeProbe } from './helpers.mjs';

const CHECKING = 'Checking API…';
const OK_TEXT = 'API: ok';
const REASONS = ['timeout', 'network', 'bad-status', 'invalid-response'];
const HEALTH_ENDPOINT = '/api/health';

let probe;
let home;

function fact(name) {
  const entry = home?.[name];
  assert.ok(entry, `home probe did not produce scenario "${name}"`);
  return entry;
}

function pendingText(name) {
  return fact(name).pending.mainText;
}

function settledText(name) {
  return fact(name).settled.mainText;
}

function renderedReason(name) {
  const match = settledText(name).match(/API:\s*unreachable\s*\(([^)]*)\)/);
  return match ? match[1] : null;
}

describe('REQ-F04-5 Home loading state (AC-F04-2)', () => {
  before(() => {
    probe = runHomeProbe();
    home = probe.report.home;
  });

  it('renders "Checking API…" while the request is in flight', () => {
    const text = pendingText('pending');
    assert.ok(
      text.includes(CHECKING),
      `pending Home must render "${CHECKING}", got "${text.slice(0, 200)}"`,
    );
    assert.equal(text.includes(OK_TEXT), false, 'pending Home must not claim API: ok');
    assert.equal(/unreachable/.test(text), false, 'pending Home must not claim an error');
  });

  it('keeps the Home heading and the single <main> wrapper', () => {
    assert.deepEqual(fact('pending').pending.h1, ['Home']);
    assert.equal(fact('pending').pending.mainCount, 1);
  });
});

describe('REQ-F04-5 Home ok state (AC-F04-1)', () => {
  before(() => {
    probe = runHomeProbe();
    home = probe.report.home;
  });

  it('renders "API: ok" plus the service value from the API reply', () => {
    const text = settledText('ok');
    assert.ok(text.includes(OK_TEXT), `expected "${OK_TEXT}", got "${text.slice(0, 200)}"`);
    assert.ok(text.includes('coach-api'), 'expected the service value in the rendered text');
    assert.equal(/unreachable/.test(text), false, 'ok state must not render an error');
    assert.equal(
      text.includes(CHECKING),
      false,
      'the loading text must be replaced once the result arrives',
    );
  });

  it('boundary: an empty service value renders "API: ok" without placeholder words', () => {
    const text = settledText('ok-empty-service');
    assert.ok(text.includes(OK_TEXT));
    for (const forbidden of ['undefined', 'null', 'NaN', '[object']) {
      assert.equal(text.includes(forbidden), false, `empty service rendered "${forbidden}"`);
    }
  });

  it('boundary: a 20k service value renders without losing content or the heading', () => {
    const entry = fact('oversized-service');
    assert.deepEqual(entry.settled.h1, ['Home']);
    assert.ok(
      entry.settled.mainText.includes('a'.repeat(100)),
      'a long service value must still render',
    );
  });
});

describe('REQ-F04-5 Home error states (AC-F04-3/4/5/6)', () => {
  before(() => {
    probe = runHomeProbe();
    home = probe.report.home;
  });

  it('HTTP 500 and 503 render "API: unreachable (bad-status)"', () => {
    for (const name of ['bad-status-500', 'bad-status-503']) {
      assert.equal(renderedReason(name), 'bad-status', `${name}: wrong rendered reason`);
      assert.ok(settledText(name).includes(`API: unreachable (bad-status)`));
    }
  });

  it('a rejected fetch (offline) renders "API: unreachable (network)"', () => {
    assert.equal(renderedReason('network'), 'network');
    assert.ok(settledText('network').includes('API: unreachable (network)'));
  });

  it('schema mismatches and non-JSON bodies render "API: unreachable (invalid-response)"', () => {
    for (const name of [
      'invalid-response-missing-service',
      'invalid-response-extra-field',
      'invalid-response-non-json',
    ]) {
      assert.equal(renderedReason(name), 'invalid-response', `${name}: wrong rendered reason`);
    }
  });

  it('the 5000 ms timeout renders "API: unreachable (timeout)"', () => {
    assert.equal(renderedReason('timeout'), 'timeout');
    assert.ok(settledText('timeout').includes('API: unreachable (timeout)'));
  });

  it('boundary: the timeout state is reached by the 5000 ms timer, not earlier', () => {
    const entry = fact('timeout');
    assert.deepEqual(entry.timers.delays, [5000], 'the timeout must be a 5000 ms timer');
    assert.equal(entry.timers.fired, 1, 'the timeout timer must have fired');
    assert.ok(
      pendingText('pending').includes(CHECKING),
      'the page must still be pending before the timer fires',
    );
  });
});

describe('REQ-F04-8 error text is limited to the four reason codes (AC-F04-8)', () => {
  before(() => {
    probe = runHomeProbe();
    home = probe.report.home;
  });

  it('every rendered reason is one of the four contract codes', () => {
    for (const [name, entry] of Object.entries(home)) {
      const match = entry.settled.mainText.match(/API:\s*unreachable\s*\(([^)]*)\)/);
      if (!match) continue;
      assert.ok(
        REASONS.includes(match[1]),
        `${name} rendered reason "${match[1]}" which is not a contract code`,
      );
    }
  });

  it('no response body, raw error message or HTML ever reaches the page', () => {
    const forbidden = [
      'SENTINEL_RESPONSE_BODY',
      'SENTINEL_SERVICE_UNAVAILABLE',
      'SENTINEL_HTML_BODY',
      'SENTINEL_ERROR_MESSAGE',
      'SENTINEL_FETCH_ERROR',
      'Failed to fetch',
      'Unexpected token',
      '<!doctype',
      '<html',
      '{"error"',
      'Service Unavailable',
    ];
    for (const [name, entry] of Object.entries(home)) {
      const text = `${entry.pending.mainText} ${entry.settled.mainText}`;
      for (const needle of forbidden) {
        assert.equal(text.includes(needle), false, `${name} rendered leaked text "${needle}"`);
      }
    }
  });

  it('status codes from the reply are not rendered next to the reason', () => {
    for (const name of ['bad-status-500', 'bad-status-503']) {
      const text = settledText(name);
      assert.equal(/unreachable\s*\([^)]*\d/.test(text), false, `${name} rendered a status code`);
    }
  });
});

describe('security/XSS: service payloads render as text (AC-F04-7)', () => {
  before(() => {
    probe = runHomeProbe();
    home = probe.report.home;
  });

  it('a <script> payload in service is literal text and injects no element', () => {
    const entry = fact('xss-script');
    assert.ok(
      entry.settled.mainText.includes('<script>alert(1)</script>'),
      'the payload must be visible as literal text',
    );
    assert.equal(entry.settled.dangerousElements.script, 0, 'a <script> element was injected');
    assert.equal(entry.settled.dangerousElements.img, 0);
    assert.deepEqual(entry.settled.handlerAttributes, [], 'inline handlers were injected');
    assert.equal(/<script/i.test(entry.settled.mainHtml), false, 'main HTML contains a script tag');
  });

  it('an <img onerror=...> payload in service renders as text with no image element', () => {
    const entry = fact('xss-img');
    assert.ok(entry.settled.mainText.includes('<img src=x onerror=alert(1)>'));
    assert.equal(entry.settled.dangerousElements.img, 0, 'an <img> element was injected');
    assert.deepEqual(entry.settled.handlerAttributes, [], 'an inline handler was injected');
    assert.equal(/<img/i.test(entry.settled.mainHtml), false, 'main HTML contains an img tag');
  });

  it('an attribute-breakout payload cannot create an attribute or handler', () => {
    const entry = fact('xss-attr-breakout');
    assert.ok(entry.settled.mainText.includes('onmouseover="alert(1)"'));
    assert.deepEqual(entry.settled.handlerAttributes, []);
    assert.equal(entry.settled.dangerousElements.script, 0);
    assert.equal(entry.settled.dangerousElements.img, 0);
  });

  it('no scenario renders script, iframe, object, embed or img elements', () => {
    for (const [name, entry] of Object.entries(home)) {
      for (const [tag, count] of Object.entries(entry.settled.dangerousElements)) {
        assert.equal(count, 0, `${name} rendered ${count} <${tag}> element(s)`);
      }
      assert.deepEqual(
        entry.settled.handlerAttributes,
        [],
        `${name} rendered inline handler attributes`,
      );
    }
  });

  it('AGENTS.md untrusted free text: control characters are stripped from the rendered service', () => {
    const text = settledText('control-chars');
    const controlChars = [...text]
      .map((character) => character.codePointAt(0))
      .filter((code) => code < 0x20 || (code >= 0x7f && code <= 0x9f));
    assert.deepEqual(controlChars, [], 'control characters reached the rendered page');
    assert.ok(text.includes('API: ok'), 'the status must still render');
  });

  it('AGENTS.md untrusted free text: an oversized service cannot flood the page', () => {
    const text = settledText('oversized-service');
    assert.ok(
      text.length < 1000,
      `20k service payload rendered ${text.length} characters; display must be bounded`,
    );
    assert.ok(
      text.includes('a'.repeat(100)),
      'the service value must still be shown (truncated, not dropped)',
    );
    assert.deepEqual(fact('oversized-service').settled.h1, ['Home']);
  });
});

describe('REQ-F04-4 no console output while fetching and rendering (AC-F04-8)', () => {
  before(() => {
    probe = runHomeProbe();
    home = probe.report.home;
  });

  it('no console.* call during any Home scenario', () => {
    assert.deepEqual(probe.report.consoleCalls, [], 'Home page logged to the console');
    for (const [name, entry] of Object.entries(home)) {
      assert.deepEqual(entry.consoleCalls, [], `scenario ${name} logged to the console`);
    }
  });

  it('no unhandled rejection or uncaught exception during rendering', () => {
    assert.deepEqual(probe.report.unhandled, [], 'rendering produced an unhandled rejection');
    for (const [name, entry] of Object.entries(home)) {
      assert.deepEqual(entry.unhandled, [], `scenario ${name} produced an unhandled rejection`);
    }
  });
});

describe('REQ-F04-5 unmount behaviour (AC-F04-10)', () => {
  before(() => {
    probe = runHomeProbe();
    home = probe.report.home;
  });

  it('unmounting while pending aborts the in-flight request', () => {
    const entry = fact('pending');
    assert.equal(entry.fetchCalls.length, 1, 'Home must issue exactly one health request');
    assert.equal(entry.fetchCalls[0].signalPresent, true, 'the request must carry a signal');
    assert.equal(
      entry.fetchCalls[0].signalAborted,
      true,
      'unmount must abort the in-flight health request',
    );
  });

  it('unmounting while pending leaves no timer behind and logs nothing', () => {
    const entry = fact('pending');
    assert.equal(entry.timers.leaked, 0, `unmount leaked ${entry.timers.leaked} timer(s)`);
    assert.equal(entry.timers.created, 1, 'expected one health timer during the pending state');
    assert.deepEqual(entry.consoleCalls, [], 'unmount produced console output');
    assert.deepEqual(entry.unhandled, [], 'unmount produced an unhandled rejection');
  });

  it('every settled scenario clears its timer (no leak on the happy path either)', () => {
    for (const [name, entry] of Object.entries(home)) {
      assert.equal(entry.timers.leaked, 0, `${name} leaked ${entry.timers.leaked} timer(s)`);
    }
  });
});

describe('privacy and 375 px structure (REQ-F04-8, REQ-F04-9)', () => {
  before(() => {
    probe = runHomeProbe();
    home = probe.report.home;
  });

  it('mounting Home issues exactly one same-origin /api/health request and nothing else', () => {
    for (const [name, entry] of Object.entries(home)) {
      assert.equal(entry.fetchCalls.length, 1, `${name}: expected exactly one fetch call`);
      assert.equal(entry.fetchCalls[0].url, HEALTH_ENDPOINT, `${name}: wrong endpoint`);
      assert.equal(entry.fetchCalls[0].hasBody, false, `${name}: request body sent`);
    }
  });

  it('no network API other than fetch and no web storage writes during render', () => {
    for (const call of probe.report.privacy.networkCalls) {
      assert.equal(call, `fetch:${HEALTH_ENDPOINT}`, `unexpected network access: ${call}`);
    }
    assert.deepEqual(
      probe.report.privacy.storageCalls,
      [],
      'rendering must not touch localStorage or sessionStorage',
    );
  });

  it('the status block adds no fixed pixel widths (375 px layout unchanged)', () => {
    for (const [name, entry] of Object.entries(home)) {
      assert.deepEqual(
        entry.settled.inlineWidths,
        [],
        `${name} rendered an inline pixel width: ${JSON.stringify(entry.settled.inlineWidths)}`,
      );
      assert.deepEqual(
        entry.pending.inlineWidths,
        [],
        `${name} rendered an inline pixel width while pending`,
      );
    }
  });
});
