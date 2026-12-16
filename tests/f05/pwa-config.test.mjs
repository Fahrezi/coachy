/**
 * F05 — PWA options module contract (REQ-F05-1, REQ-F05-3, REQ-F05-4,
 * REQ-F05-11; AC-F05-3, AC-F05-5).
 *
 * Evaluates the real `apps/web/src/pwa/pwaConfig.ts` (bundled with esbuild) and
 * asserts the manifest values fixed by the feature card and plan.md §PWA
 * contract, plus the Workbox `NetworkOnly` rule for same-origin `/api/*`.
 * RegExp patterns are evaluated against `url.href` (Workbox `RegExpRoute`
 * semantics: `regExp.exec(url.href)`), with `url.pathname` reported as a
 * diagnostic so a pathname-only regex cannot pass as a working rule.
 *
 * Run: node --test tests/f05/*.test.mjs
 */
import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';
import { APP_ORIGIN, MANIFEST_CONTRACT, runPwaConfigProbe } from './helpers.mjs';

let report;

/** True when the rule's urlPattern matches the given probe URL under Workbox semantics. */
function matches(rule, key) {
  const result = rule.match[key];
  assert.ok(result, `rule has no match matrix entry "${key}"`);
  if (result.kind === 'regexp') {
    if (!result.href && result.pathname) {
      assert.fail(
        `urlPattern /${rule.urlPattern.source}/ matches url.pathname but not url.href; ` +
          'Workbox RegExpRoute tests url.href, so the rule would never fire in the SW',
      );
    }
    return result.href;
  }
  if (result.kind === 'function') {
    assert.equal(result.error, null, `urlPattern function threw for ${key}: ${result.error}`);
    return result.result === true;
  }
  if (result.kind === 'string') return result.href;
  assert.fail(`unsupported urlPattern kind "${result.kind}" for ${key}`);
}

function apiRules() {
  const rules = report.runtimeCaching;
  assert.ok(Array.isArray(rules) && rules.length > 0, 'runtimeCaching must be a non-empty array');
  return rules.filter((rule) => matches(rule, 'apiHealth'));
}

describe('REQ-F05-1 pwaConfig exports', () => {
  before(() => {
    report = runPwaConfigProbe().report;
  });

  it('exports pwaManifest and runtimeCaching from apps/web/src/pwa/pwaConfig.ts', () => {
    assert.ok(
      report.exportNames.includes('pwaManifest'),
      `pwaConfig must export pwaManifest, exports: ${report.exportNames.join(', ')}`,
    );
    assert.ok(
      report.exportNames.includes('runtimeCaching'),
      `pwaConfig must export runtimeCaching, exports: ${report.exportNames.join(', ')}`,
    );
    assert.equal(report.manifestType, 'object', 'pwaManifest must be an object literal');
    assert.equal(report.runtimeCachingType, 'array', 'runtimeCaching must be an array');
  });

  it('pwaManifest carries the exact contract fields', () => {
    const manifest = report.manifest;
    assert.ok(manifest, 'pwaManifest is missing');
    for (const [field, expected] of Object.entries(MANIFEST_CONTRACT)) {
      assert.equal(
        manifest[field],
        expected,
        `manifest.${field} must be ${JSON.stringify(expected)}`,
      );
    }
  });

  it('pwaManifest has a non-empty description', () => {
    assert.equal(typeof report.manifest.description, 'string', 'description must be a string');
    assert.ok(
      report.manifest.description.trim().length >= 10,
      `description is too short: ${JSON.stringify(report.manifest.description)}`,
    );
  });

  it('theme_color and background_color are valid 6-digit hex strings', () => {
    for (const field of ['theme_color', 'background_color']) {
      const value = report.manifest[field];
      assert.equal(typeof value, 'string', `manifest.${field} must be a string`);
      assert.match(value, /^#[0-9a-fA-F]{6}$/, `manifest.${field} is not a 6-digit hex: ${value}`);
    }
  });

  it('AC-F05-3: icons list the two contract icon paths with sizes, type and purpose', () => {
    const icons = report.manifest.icons;
    assert.ok(Array.isArray(icons), 'manifest.icons must be an array');
    assert.equal(
      icons.length,
      2,
      `manifest.icons must list exactly two icons, got ${icons.length}`,
    );
    const bySrc = new Map(icons.map((icon) => [icon.src, icon]));
    for (const expected of [
      { src: '/icons/icon-192.png', sizes: '192x192' },
      { src: '/icons/icon-512.png', sizes: '512x512' },
    ]) {
      const icon = bySrc.get(expected.src);
      assert.ok(icon, `manifest.icons is missing ${expected.src}`);
      assert.equal(icon.sizes, expected.sizes, `${expected.src} sizes must be ${expected.sizes}`);
      assert.equal(icon.type, 'image/png', `${expected.src} type must be image/png`);
      assert.equal(icon.purpose, 'any', `${expected.src} purpose must be "any"`);
    }
  });

  it('manifest contains no external URL and no user/health/secret data', () => {
    const json = JSON.stringify(report.manifest);
    assert.equal(
      /https?:\/\//i.test(json),
      false,
      'manifest must not reference an external origin',
    );
    for (const key of ['user', 'email', 'token', 'secret', 'health', 'profile', 'session']) {
      assert.equal(
        Object.keys(report.manifest).some((manifestKey) => manifestKey.toLowerCase().includes(key)),
        false,
        `manifest must not carry "${key}" data`,
      );
    }
  });
});

describe('REQ-F05-3 / AC-F05-5 Workbox NetworkOnly rule for same-origin /api/*', () => {
  before(() => {
    report = runPwaConfigProbe().report;
  });

  it('there is a runtimeCaching rule with handler NetworkOnly for /api/health', () => {
    const rules = apiRules();
    assert.ok(rules.length >= 1, 'no runtimeCaching rule matches https://example.test/api/health');
    assert.ok(
      rules.some((rule) => rule.handler === 'NetworkOnly'),
      `the rule matching /api/health must be NetworkOnly, got ${rules
        .map((rule) => rule.handler)
        .join(', ')}`,
    );
  });

  it('AC-F05-5: the NetworkOnly rule does not match https://example.test/plan', () => {
    const networkOnly = apiRules().filter((rule) => rule.handler === 'NetworkOnly');
    assert.ok(networkOnly.length >= 1, 'no NetworkOnly rule matches /api/health');
    for (const rule of networkOnly) {
      assert.equal(
        matches(rule, 'plan'),
        false,
        `the NetworkOnly /api rule must not match /plan (pattern ${JSON.stringify(rule.urlPattern)})`,
      );
    }
  });

  it('boundaries: /api/health/ and /api/health?query match, /apiary does not', () => {
    for (const rule of apiRules().filter((candidate) => candidate.handler === 'NetworkOnly')) {
      assert.equal(
        matches(rule, 'apiHealthTrailingSlash'),
        true,
        'trailing slash must still match',
      );
      assert.equal(matches(rule, 'apiHealthWithQuery'), true, 'query string must still match');
      assert.equal(
        matches(rule, 'apiSibling'),
        false,
        `"/apiary" is not under /api/ (pattern ${JSON.stringify(rule.urlPattern)})`,
      );
    }
  });

  it('no cache-handling rule matches an API URL (API responses are never cached)', () => {
    const cachingHandlers = ['CacheFirst', 'CacheOnly', 'NetworkFirst', 'StaleWhileRevalidate'];
    for (const rule of report.runtimeCaching) {
      if (!cachingHandlers.includes(rule.handler)) continue;
      assert.equal(
        matches(rule, 'apiHealth'),
        false,
        `rule handler ${rule.handler} must not match /api/health (REQ-F05-11)`,
      );
    }
  });

  it('every rule declares a supported Workbox handler', () => {
    const supported = ['NetworkOnly', 'NetworkFirst', 'CacheFirst', 'StaleWhileRevalidate'];
    for (const rule of report.runtimeCaching) {
      assert.ok(
        supported.includes(rule.handler),
        `unsupported handler ${JSON.stringify(rule.handler)} (contract: ${supported.join(', ')})`,
      );
      assert.ok(
        ['regexp', 'function', 'string'].includes(rule.urlPattern.kind),
        `unsupported urlPattern kind ${rule.urlPattern.kind}`,
      );
    }
  });

  it('runtimeCaching rules carry no options that would cache or expire API bodies', () => {
    for (const rule of apiRules()) {
      const optionsKeys = rule.optionsKeys ?? [];
      for (const forbidden of ['cacheName', 'expiration', 'cacheableResponse', 'backgroundSync']) {
        assert.equal(
          optionsKeys.includes(forbidden),
          false,
          `the /api rule must not configure "${forbidden}"`,
        );
      }
    }
  });
});

describe('REQ-F05-2 exported Workbox options (when the module exports them)', () => {
  before(() => {
    report = runPwaConfigProbe().report;
  });

  it('if pwaWorkboxOptions is exported it matches the contract', () => {
    const options = report.workboxOptions;
    if (!options) return;
    assert.equal(options.navigateFallback, '/index.html', 'navigateFallback must be /index.html');
    assert.ok(Array.isArray(options.navigateFallbackDenylist), 'navigateFallbackDenylist required');
    const denylistEntry = options.navigateFallbackDenylist[0];
    assert.ok(denylistEntry, 'navigateFallbackDenylist must contain the /api/ pattern');
    assert.equal(
      denylistEntry.matchApiHealth.pathname ?? denylistEntry.matchApiHealth.result,
      true,
      `the denylist pattern must deny /api/health (${APP_ORIGIN}/api/health)`,
    );
    assert.equal(
      denylistEntry.matchPlan.pathname ?? denylistEntry.matchPlan.result,
      false,
      `the denylist pattern must not deny /plan (${APP_ORIGIN}/plan)`,
    );
  });
});
