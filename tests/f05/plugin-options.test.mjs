/**
 * F05 — `vite-plugin-pwa` wiring (REQ-F05-2, REQ-F05-3, REQ-F05-8;
 * AC-F05-6, AC-F05-9).
 *
 * Loads the real `apps/web/vite.config.ts` with a recording
 * `vite-plugin-pwa` stub (all other plugins stay real) and asserts the options
 * the developer passes: `registerType: 'autoUpdate'`, auto registration,
 * `devOptions.enabled === false`, the precache/navigateFallback contract, the
 * `/api/` denylist and the shared `runtimeCaching` rules from `pwaConfig.ts`.
 *
 * Run: node --test tests/f05/*.test.mjs
 */
import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';
import { runViteConfigProbe } from './helpers.mjs';

let report;

function apiPatternMatches(workbox) {
  const denylist = workbox?.navigateFallbackDenylist ?? [];
  assert.ok(Array.isArray(denylist) && denylist.length >= 1, 'navigateFallbackDenylist is empty');
  return denylist.some((entry) => entry.matchApiHealth.pathname ?? entry.matchApiHealth.result);
}

function apiPatternMissesPlan(workbox) {
  const denylist = workbox?.navigateFallbackDenylist ?? [];
  return denylist.every((entry) => {
    const match = entry.matchPlan;
    // Workbox's NavigationRoute tests the denylist against `pathname + search`.
    return (match.pathname ?? match.result) === false;
  });
}

describe('REQ-F05-2 VitePWA registration in apps/web/vite.config.ts', () => {
  before(() => {
    report = runViteConfigProbe().report;
  });

  it('loads as a valid Vite config in build and serve mode', () => {
    assert.equal(report.build.configLoaded, true, 'vite.config.ts produced no config');
    assert.equal(report.serve.configLoaded, true, 'vite.config.ts produced no dev config');
    assert.ok(report.build.pluginCount >= 3, 'React, Tailwind and VitePWA plugins must be present');
  });

  it('keeps the React and Tailwind plugins registered next to the PWA plugin', () => {
    const names = report.build.pluginNames.join(' ');
    assert.match(names, /react/i, 'the React plugin must stay registered');
    assert.match(names, /tailwind/i, 'the Tailwind plugin must stay registered');
    assert.match(names, /pwa/i, 'the PWA plugin must be registered');
  });

  it('calls VitePWA exactly once in the build config', () => {
    assert.equal(
      report.buildCallCount,
      1,
      `VitePWA must be registered exactly once, got ${report.buildCallCount} calls`,
    );
  });

  it('passes the exported pwaManifest object to VitePWA', () => {
    const options = report.calls[0];
    assert.ok(options, 'no VitePWA options were recorded');
    assert.equal(
      options.manifestIsPwaConfig,
      true,
      'VitePWA must receive the pwaManifest exported by src/pwa/pwaConfig.ts',
    );
  });

  it("sets registerType: 'autoUpdate' (REQ-F05-11: no update prompt UI)", () => {
    assert.equal(report.calls[0].registerType, 'autoUpdate');
  });

  it('REQ-F05-2: uses automatic registration (injectRegister auto or its default)', () => {
    const injectRegister = report.calls[0].injectRegister;
    assert.ok(
      injectRegister === 'auto' || injectRegister === null,
      `injectRegister must be "auto" (or omitted, which is the plugin default), got ${JSON.stringify(
        injectRegister,
      )}`,
    );
  });

  it('AC-F05-6: devOptions.enabled is the literal false', () => {
    const devOptions = report.calls[0].devOptions;
    assert.ok(devOptions && typeof devOptions === 'object', 'devOptions must be configured');
    assert.equal(devOptions.enabled, false, 'devOptions.enabled must be false (no SW in dev)');
  });

  it('uses the default generateSW strategy (no injectManifest SW file)', () => {
    const options = report.calls[0];
    assert.ok(
      options.strategies === null || options.strategies === 'generateSW',
      `strategies must be generateSW, got ${JSON.stringify(options.strategies)}`,
    );
    assert.equal(options.srcDir, null, 'no injectManifest srcDir is expected (generateSW)');
    assert.equal(options.filename, null, 'no injectManifest filename is expected (generateSW)');
  });
});

describe('REQ-F05-2 Workbox options passed to the plugin', () => {
  before(() => {
    report = runViteConfigProbe().report;
  });

  it('AC-F05-9: navigateFallback is /index.html', () => {
    const workbox = report.calls[0].workbox;
    assert.ok(workbox && typeof workbox === 'object', 'workbox options must be configured');
    assert.equal(workbox.navigateFallback, '/index.html');
  });

  it('AC-F05-9: navigateFallbackDenylist covers /api/ and not /plan', () => {
    const workbox = report.calls[0].workbox;
    assert.equal(apiPatternMatches(workbox), true, 'the denylist must match /api/health');
    assert.equal(apiPatternMissesPlan(workbox), true, 'the denylist must not match /plan');
  });

  it('passes the exported runtimeCaching rules to Workbox', () => {
    const options = report.calls[0];
    assert.equal(
      options.workboxRuntimeCachingIsPwaConfig,
      true,
      'workbox.runtimeCaching must be the runtimeCaching array exported by pwaConfig.ts',
    );
    assert.ok(
      Array.isArray(options.workbox.runtimeCaching),
      'workbox.runtimeCaching must be an array',
    );
  });

  it('the Workbox NetworkOnly rule still matches /api/health and misses /plan', () => {
    const rules = report.calls[0].workbox.runtimeCaching;
    assert.ok(Array.isArray(rules) && rules.length >= 1, 'no runtimeCaching rules were passed');
    const networkOnly = rules.filter((rule) => rule.handler === 'NetworkOnly');
    assert.ok(networkOnly.length >= 1, 'no NetworkOnly rule was passed to Workbox');
    assert.ok(
      networkOnly.some(
        (rule) => (rule.match.apiHealth.href ?? rule.match.apiHealth.result) === true,
      ),
      'the NetworkOnly rule must match /api/health',
    );
    assert.ok(
      networkOnly.every((rule) => (rule.match.plan.href ?? rule.match.plan.result) !== true),
      'the NetworkOnly rule must not match /plan',
    );
  });

  it('does not enable background sync or push/notification options', () => {
    const workboxKeys = report.calls[0].workbox.keys ?? [];
    for (const forbidden of ['backgroundSync', 'push', 'notification', 'periodicSync']) {
      assert.equal(
        workboxKeys.includes(forbidden),
        false,
        `background sync / push is out of scope (found "${forbidden}")`,
      );
    }
  });
});
