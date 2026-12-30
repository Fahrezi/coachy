import { describe, expect, it } from 'vitest';

import indexHtml from '../../index.html?raw';
import { GLASS_TOKENS } from '../ui/theme';
import {
  PWA_API_NAVIGATE_DENYLIST,
  PWA_API_URL_PATTERN,
  PWA_BACKGROUND_COLOR,
  PWA_NAVIGATE_FALLBACK,
  PWA_THEME_COLOR,
  pwaManifest,
  pwaWorkboxOptions,
  runtimeCaching,
} from './pwaConfig';

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

/** Every manifest string value, so the whole object can be scanned for external origins. */
function manifestStrings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(manifestStrings);
  if (value && typeof value === 'object') {
    return Object.values(value).flatMap(manifestStrings);
  }
  return [];
}

describe('pwaManifest (REQ-F05-1, REQ-F05-4)', () => {
  it('carries the contract identity fields', () => {
    expect(pwaManifest.name).toBe('Running Coach');
    expect(pwaManifest.short_name).toBe('Coach');
    expect(pwaManifest.start_url).toBe('/');
    expect(pwaManifest.scope).toBe('/');
    expect(pwaManifest.display).toBe('standalone');
  });

  it('has a non-empty, bounded description', () => {
    expect(typeof pwaManifest.description).toBe('string');
    expect(pwaManifest.description.trim().length).toBeGreaterThan(0);
    expect(pwaManifest.description.length).toBeLessThanOrEqual(200);
  });

  it('uses valid 6-digit hex colors matching the exported constants', () => {
    expect(pwaManifest.theme_color).toMatch(HEX_COLOR);
    expect(pwaManifest.background_color).toMatch(HEX_COLOR);
    expect(pwaManifest.theme_color).toBe(PWA_THEME_COLOR);
    expect(pwaManifest.background_color).toBe(PWA_BACKGROUND_COLOR);
    expect(HEX_COLOR.test(PWA_THEME_COLOR)).toBe(true);
    expect(HEX_COLOR.test(PWA_BACKGROUND_COLOR)).toBe(true);
  });

  it('uses the Dusk theme color and bone background from the design tokens', () => {
    expect(PWA_THEME_COLOR).toBe(GLASS_TOKENS.light.primary);
    expect(PWA_BACKGROUND_COLOR).toBe(GLASS_TOKENS.light.background);
  });

  it('matches index.html, which opts into safe areas and loads no external origin', () => {
    expect(indexHtml).toContain(`<meta name="theme-color" content="${PWA_THEME_COLOR}" />`);
    expect(indexHtml).toContain(
      'content="width=device-width, initial-scale=1, viewport-fit=cover"',
    );
    expect(indexHtml).not.toMatch(/https?:|="\/\//i);
  });

  it('lists exactly the two local PNG icons with sizes, type and purpose', () => {
    expect(pwaManifest.icons).toStrictEqual([
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ]);
  });

  it('declares an icon `sizes` value that matches the file name dimension', () => {
    for (const icon of pwaManifest.icons) {
      const declared = Number.parseInt(icon.sizes.replace(/x\d+$/, ''), 10);
      const fromName = Number.parseInt(icon.src.replace(/^.*icon-(\d+)\.png$/, '$1'), 10);

      expect(declared).toBe(fromName);
      expect(icon.sizes).toBe(`${declared}x${declared}`);
    }
  });

  it('references only same-origin paths (no external origin anywhere)', () => {
    for (const value of manifestStrings(pwaManifest)) {
      expect(value).not.toMatch(/^[a-z][a-z0-9+.-]*:/i);
      expect(value).not.toContain('://');
    }
    for (const icon of pwaManifest.icons) {
      expect(icon.src.startsWith('/')).toBe(true);
    }
  });

  it('carries no user, health or environment data', () => {
    const serialized = JSON.stringify(pwaManifest);

    expect(serialized).not.toMatch(/token|secret|email|password|api[_-]?key/i);
    expect(serialized.length).toBeLessThan(1000);
  });
});

describe('runtimeCaching (REQ-F05-3, REQ-F05-11)', () => {
  const rule = runtimeCaching.find((entry) => entry.handler === 'NetworkOnly');

  it('contains exactly one rule, a NetworkOnly passthrough', () => {
    expect(runtimeCaching).toHaveLength(1);
    expect(rule).toBeDefined();
    expect(rule?.handler).toBe('NetworkOnly');
  });

  it('matches same-origin /api/ request URLs', () => {
    const pattern = rule?.urlPattern;

    expect(pattern).toBeInstanceOf(RegExp);
    expect(pattern?.test(new URL('https://example.test/api/health').href)).toBe(true);
    expect(pattern?.test(new URL('https://example.test/api/health?probe=1').href)).toBe(true);
    expect(pattern?.test(new URL('http://localhost/api/other').href)).toBe(true);
  });

  it('does not match the app-shell routes', () => {
    const pattern = rule?.urlPattern as RegExp;

    for (const path of ['/', '/plan', '/plan/extra', '/reviews', '/settings', '/apix/health']) {
      expect(pattern.test(new URL(`https://example.test${path}`).href)).toBe(false);
    }
  });

  it('is a path pattern, so Workbox RegExpRoute can only match it same-origin', () => {
    // Workbox's RegExpRoute tests the pattern against `url.href` and rejects a
    // cross-origin match whose index is not 0. The pattern never matches at
    // index 0 of an absolute URL, so `/api/` on another origin is out of scope.
    const match = PWA_API_URL_PATTERN.exec('https://other.test/api/health');

    expect(match?.index).toBeGreaterThan(0);
    expect(PWA_API_URL_PATTERN.source.startsWith('^')).toBe(false);
    expect(PWA_API_URL_PATTERN.flags).toBe('');
  });

  it('never caches: no cacheName, expiration, background sync or timeout options', () => {
    expect(rule).toBeDefined();
    expect(Object.keys(rule ?? {})).toStrictEqual(['urlPattern', 'handler']);
    expect(JSON.stringify(runtimeCaching)).not.toMatch(
      /cacheName|expiration|backgroundSync|networkTimeoutSeconds|CacheFirst|StaleWhileRevalidate|NetworkFirst/,
    );
  });
});

describe('pwaWorkboxOptions (REQ-F05-2, AC-F05-9)', () => {
  it('serves the SPA shell with /index.html as the navigation fallback', () => {
    expect(pwaWorkboxOptions.navigateFallback).toBe('/index.html');
    expect(PWA_NAVIGATE_FALLBACK).toBe('/index.html');
  });

  it('denies the navigation fallback for /api/ paths only', () => {
    const denylist = pwaWorkboxOptions.navigateFallbackDenylist;

    expect(denylist).toStrictEqual(PWA_API_NAVIGATE_DENYLIST);

    const denied = (pathname: string): boolean =>
      (denylist ?? []).some((pattern) => pattern.test(pathname));

    expect(denied('/api/health')).toBe(true);
    expect(denied('/api/')).toBe(true);
    expect(denied('/plan')).toBe(false);
    expect(denied('/')).toBe(false);
    expect(denied('/apiary')).toBe(false);
  });

  it('configures nothing beyond precache globs, the navigation fallback and the API denylist', () => {
    expect(Object.keys(pwaWorkboxOptions).sort()).toStrictEqual([
      'globPatterns',
      'navigateFallback',
      'navigateFallbackDenylist',
      'runtimeCaching',
    ]);
  });

  it('adds no analytics, background sync, push or update-prompt option', () => {
    const serialized = JSON.stringify(pwaWorkboxOptions);

    expect(serialized).not.toMatch(
      /offlineGoogleAnalytics|google-analytics|backgroundSync|broadcastUpdate|push|analytics/i,
    );
  });

  it('precaches the built app shell assets and passes the runtime-caching rules through', () => {
    expect(pwaWorkboxOptions.runtimeCaching).toBe(runtimeCaching);
    expect(pwaWorkboxOptions.globPatterns).toEqual(['**/*.{js,css,html,woff2}']);
    expect(pwaWorkboxOptions.globPatterns?.join(' ')).toContain('js');
    expect(pwaWorkboxOptions.globPatterns?.join(' ')).toContain('css');
    expect(pwaWorkboxOptions.globPatterns?.join(' ')).toContain('html');
    expect(pwaWorkboxOptions.globPatterns?.join(' ')).toContain('woff2');
    expect(JSON.stringify(pwaWorkboxOptions.globPatterns)).not.toContain('api');
    expect(pwaWorkboxOptions.globPatterns).not.toContain('**/*');
  });
});
