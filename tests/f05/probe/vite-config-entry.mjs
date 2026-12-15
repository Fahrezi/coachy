/**
 * F05 probe — evaluate the real `apps/web/vite.config.ts` with a recording
 * `vite-plugin-pwa` stub (see tests/f05/helpers.mjs `runViteConfigProbe`).
 *
 * The stub records every `VitePWA(options)` call so the suite can assert the
 * options the developer passes: registerType, injectRegister, devOptions,
 * manifest identity and the Workbox options. Everything else in the config
 * stays real; the remaining plugins are resolved from `apps/web/node_modules`.
 */
import process from 'node:process';
import * as pwaConfig from '../../../apps/web/src/pwa/pwaConfig.ts';

const { URL, Request } = globalThis;

const START = '__F05_PROBE_START__';
const END = '__F05_PROBE_END__';
const APP_ORIGIN = 'https://example.test';

function describePattern(pattern) {
  if (pattern instanceof RegExp)
    return { kind: 'regexp', source: pattern.source, flags: pattern.flags };
  if (typeof pattern === 'function') return { kind: 'function' };
  if (typeof pattern === 'string') return { kind: 'string', value: pattern };
  return { kind: typeof pattern };
}

function matchPattern(pattern, url) {
  const sameOrigin = url.origin === APP_ORIGIN;
  if (pattern instanceof RegExp) {
    const flags = pattern.flags.replace('g', '');
    return {
      kind: 'regexp',
      href: new RegExp(pattern.source, flags).test(url.href),
      pathname: new RegExp(pattern.source, flags).test(url.pathname),
    };
  }
  if (typeof pattern === 'function') {
    try {
      return {
        kind: 'function',
        result: Boolean(pattern({ url, sameOrigin, request: new Request(url.href) })),
        error: null,
      };
    } catch (error) {
      return { kind: 'function', result: null, error: String(error && error.message) };
    }
  }
  if (typeof pattern === 'string') {
    return {
      kind: 'string',
      href: url.href.startsWith(pattern),
      pathname: url.pathname.startsWith(pattern),
    };
  }
  return { kind: typeof pattern };
}

function describeRule(rule) {
  if (!rule || typeof rule !== 'object') return { invalid: true, value: rule ?? null };
  return {
    keys: Object.keys(rule).sort(),
    handler: rule.handler ?? null,
    urlPattern: describePattern(rule.urlPattern),
    match: {
      apiHealth: matchPattern(rule.urlPattern, new URL(`${APP_ORIGIN}/api/health`)),
      plan: matchPattern(rule.urlPattern, new URL(`${APP_ORIGIN}/plan`)),
    },
  };
}

function describeWorkbox(workbox) {
  if (!workbox || typeof workbox !== 'object') return workbox ?? null;
  const denylist = Array.isArray(workbox.navigateFallbackDenylist)
    ? workbox.navigateFallbackDenylist.map((pattern) => ({
        pattern: describePattern(pattern),
        matchApiHealth: matchPattern(pattern, new URL(`${APP_ORIGIN}/api/health`)),
        matchPlan: matchPattern(pattern, new URL(`${APP_ORIGIN}/plan`)),
      }))
    : null;
  return {
    keys: Object.keys(workbox).sort(),
    navigateFallback: workbox.navigateFallback ?? null,
    navigateFallbackDenylist: denylist,
    runtimeCaching: Array.isArray(workbox.runtimeCaching)
      ? workbox.runtimeCaching.map(describeRule)
      : (workbox.runtimeCaching ?? null),
  };
}

function describeOptions(options) {
  if (!options || typeof options !== 'object') return { invalid: true, value: options ?? null };
  return {
    keys: Object.keys(options).sort(),
    registerType: options.registerType ?? null,
    injectRegister: options.injectRegister ?? null,
    devOptions: options.devOptions ?? null,
    strategies: options.strategies ?? null,
    srcDir: options.srcDir ?? null,
    filename: options.filename ?? null,
    manifest: options.manifest ?? null,
    manifestIsPwaConfig: options.manifest === pwaConfig.pwaManifest,
    workbox: describeWorkbox(options.workbox),
    workboxRuntimeCachingIsPwaConfig:
      options.workbox && options.workbox.runtimeCaching === pwaConfig.runtimeCaching,
    topLevelRuntimeCachingIsPwaConfig: options.runtimeCaching === pwaConfig.runtimeCaching,
  };
}

const module = await import('../../../apps/web/vite.config.ts');
const exported = module.default ?? module;
const calls = (globalThis.__F05_PWA_CALLS__ ||= []);
const afterImport = [...calls];

async function configFor(command) {
  const value =
    typeof exported === 'function'
      ? await exported({ command, mode: command === 'build' ? 'production' : 'development' })
      : exported;
  const plugins = (Array.isArray(value?.plugins) ? value.plugins.flat(Infinity) : []).filter(
    Boolean,
  );
  return {
    configLoaded: Boolean(value),
    pluginNames: plugins.map((plugin) => plugin?.name ?? typeof plugin),
    pluginCount: plugins.length,
    pwaPluginNames: plugins
      .filter((plugin) => /pwa/i.test(String(plugin?.name)))
      .map((plugin) => String(plugin.name)),
  };
}

function callsFor(command) {
  calls.length = 0;
  const snapshot = configFor(command).then((config) => ({ config, callOptions: [...calls] }));
  return snapshot;
}

const buildResult = await callsFor('build');
const serveResult = await callsFor('serve');

const buildCalls =
  typeof exported === 'function'
    ? buildResult.callOptions
    : afterImport.length > 0
      ? afterImport
      : buildResult.callOptions;
const serveCalls =
  typeof exported === 'function'
    ? serveResult.callOptions
    : afterImport.length > 0
      ? afterImport
      : serveResult.callOptions;

const report = {
  configIsFunction: typeof exported === 'function',
  buildCallCount: buildCalls.length,
  serveCallCount: serveCalls.length,
  calls: buildCalls.map(describeOptions),
  serveCalls: serveCalls.map(describeOptions),
  build: buildResult.config,
  serve: serveResult.config,
  pwaConfigExportNames: Object.keys(pwaConfig).sort(),
};

process.stdout.write(`\n${START}${JSON.stringify(report)}${END}\n`);
