/**
 * F05 probe — evaluate the real `apps/web/src/pwa/pwaConfig.ts`.
 *
 * Functions cannot survive JSON, so every `urlPattern` is evaluated here
 * against the acceptance-criteria URLs and reported as a boolean map. RegExp
 * patterns are tested against `url.href` (Workbox `RegExpRoute` semantics) and
 * additionally against `url.pathname` so a pathname-only regex is visible.
 */
import process from 'node:process';
import * as pwaConfig from '../../../apps/web/src/pwa/pwaConfig.ts';

const { URL, Request } = globalThis;

const START = '__F05_PROBE_START__';
const END = '__F05_PROBE_END__';
const APP_ORIGIN = 'https://example.test';

function matchPattern(pattern, url) {
  const sameOrigin = url.origin === APP_ORIGIN;
  if (pattern instanceof RegExp) {
    const flags = pattern.flags.replace('g', '');
    const hrefRegExp = new RegExp(pattern.source, flags);
    const pathRegExp = new RegExp(pattern.source, flags);
    return {
      kind: 'regexp',
      href: hrefRegExp.test(url.href),
      pathname: pathRegExp.test(url.pathname),
    };
  }
  if (typeof pattern === 'function') {
    try {
      const result = pattern({ url, sameOrigin, request: new Request(url.href) });
      return {
        kind: 'function',
        result: result === undefined ? null : Boolean(result),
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

function describePattern(pattern) {
  if (pattern instanceof RegExp)
    return { kind: 'regexp', source: pattern.source, flags: pattern.flags };
  if (typeof pattern === 'function') return { kind: 'function' };
  if (typeof pattern === 'string') return { kind: 'string', value: pattern };
  return { kind: typeof pattern };
}

function urlsFor(kind) {
  const path = kind === 'api' ? '/api/health' : '/plan';
  return {
    href: `${APP_ORIGIN}${path}`,
    url: new URL(`${APP_ORIGIN}${path}`),
  };
}

function matchMatrix(pattern) {
  const api = urlsFor('api');
  const plan = urlsFor('plan');
  const apiTrailing = new URL(`${APP_ORIGIN}/api/health/`);
  const apiQuery = new URL(`${APP_ORIGIN}/api/health?probe=1`);
  const apiSibling = new URL(`${APP_ORIGIN}/apiary`);
  const crossOrigin = new URL('https://other.test/api/health');
  return {
    apiHealth: matchPattern(pattern, api.url),
    apiHealthTrailingSlash: matchPattern(pattern, apiTrailing),
    apiHealthWithQuery: matchPattern(pattern, apiQuery),
    apiSibling: matchPattern(pattern, apiSibling),
    plan: matchPattern(pattern, plan.url),
    crossOriginApi: matchPattern(pattern, crossOrigin),
  };
}

function describeRule(rule) {
  if (!rule || typeof rule !== 'object') return { invalid: true, value: rule ?? null };
  return {
    keys: Object.keys(rule).sort(),
    handler: rule.handler ?? null,
    optionsKeys: rule.options ? Object.keys(rule.options).sort() : [],
    urlPattern: describePattern(rule.urlPattern),
    match: matchMatrix(rule.urlPattern),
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
    globPatterns: workbox.globPatterns ?? null,
    globIgnores: workbox.globIgnores ?? null,
  };
}

const report = {
  exportNames: Object.keys(pwaConfig).sort(),
  manifest: pwaConfig.pwaManifest ?? null,
  manifestType: typeof pwaConfig.pwaManifest,
  runtimeCachingType: Array.isArray(pwaConfig.runtimeCaching)
    ? 'array'
    : typeof pwaConfig.runtimeCaching,
  runtimeCaching: Array.isArray(pwaConfig.runtimeCaching)
    ? pwaConfig.runtimeCaching.map(describeRule)
    : (pwaConfig.runtimeCaching ?? null),
  workboxOptions: describeWorkbox(pwaConfig.pwaWorkboxOptions),
};

process.stdout.write(`\n${START}${JSON.stringify(report)}${END}\n`);
