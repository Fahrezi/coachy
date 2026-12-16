/**
 * F05 — Production build artifacts (REQ-F05-6, REQ-F05-5, REQ-F05-7,
 * REQ-F05-11; AC-F05-1, AC-F05-2, AC-F05-3, AC-F05-4).
 *
 * Runs the root `pnpm build` once, then inspects the built artifact:
 * `dist/manifest.webmanifest`, `dist/sw.js`, the two icons, the injected
 * registration script and the linked manifest. Assertions are on the artifact,
 * not on source, because the Workbox precache list exists only after a build.
 *
 * Run: node --test tests/f05/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { before, describe, it } from 'node:test';
import {
  buildWebApp,
  distDir,
  ICON_CONTRACT,
  MANIFEST_CONTRACT,
  precacheUrls,
  readJson,
  readPngInfo,
  readText,
  stripComments,
} from './helpers.mjs';

const distHtmlPath = path.join(distDir, 'index.html');
const manifestPath = path.join(distDir, 'manifest.webmanifest');
const swPath = path.join(distDir, 'sw.js');

let build;
let builtHtml = '';
let manifest = null;
let swSource = '';
let assets = [];

function cssAssets() {
  return assets.filter((name) => name.endsWith('.css'));
}

function jsAssets() {
  return assets.filter((name) => name.endsWith('.js'));
}

function builtCss() {
  return cssAssets()
    .map((name) => readText(path.join(distDir, 'assets', name)))
    .join('\n');
}

describe('F05 production build artifacts', () => {
  before(() => {
    build = buildWebApp();
    if (existsSync(distHtmlPath)) builtHtml = readText(distHtmlPath);
    if (existsSync(manifestPath)) manifest = readJson(manifestPath);
    if (existsSync(swPath)) swSource = readText(swPath);
    const assetsDir = path.join(distDir, 'assets');
    assets = existsSync(assetsDir) ? readdirSync(assetsDir).sort() : [];
  });

  it('pnpm build exits 0 from the repo root', () => {
    assert.equal(build.status, 0, build.output);
  });

  it('AC-F05-1: emits dist/manifest.webmanifest with the contract fields', () => {
    assert.equal(existsSync(manifestPath), true, 'dist/manifest.webmanifest is missing');
    assert.ok(manifest, 'dist/manifest.webmanifest is not valid JSON');
    for (const [field, expected] of Object.entries(MANIFEST_CONTRACT)) {
      assert.equal(manifest[field], expected, `built manifest.${field} must be ${expected}`);
    }
    assert.equal(typeof manifest.description, 'string');
    assert.ok(manifest.description.trim().length >= 10, 'manifest.description is too short');
    for (const field of ['theme_color', 'background_color']) {
      assert.match(
        String(manifest[field]),
        /^#[0-9a-fA-F]{6}$/,
        `built manifest.${field} must be a 6-digit hex colour`,
      );
    }
  });

  it('AC-F05-3: the built manifest lists both icons with sizes/type/purpose', () => {
    const icons = manifest?.icons ?? [];
    assert.equal(icons.length, 2, `built manifest must list two icons, got ${icons.length}`);
    for (const expected of ICON_CONTRACT) {
      const icon = icons.find((entry) => entry.src === expected.src);
      assert.ok(icon, `built manifest is missing ${expected.src}`);
      assert.equal(icon.sizes, expected.sizes);
      assert.equal(icon.type, 'image/png');
      assert.equal(icon.purpose, 'any');
    }
  });

  it('AC-F05-2: emits both icons under dist/icons at the exact pixel sizes', () => {
    for (const icon of ICON_CONTRACT) {
      const builtPath = path.join(distDir, icon.src.replace(/^\//, ''));
      const info = readPngInfo(builtPath);
      assert.equal(info.exists, true, `dist${icon.src} is missing`);
      assert.equal(info.isPng, true, `dist${icon.src} is not a valid PNG`);
      assert.equal(info.width, icon.width, `dist${icon.src} width is ${info.width}`);
      assert.equal(info.height, icon.height, `dist${icon.src} height is ${info.height}`);
    }
  });

  it('REQ-F05-5: built HTML links the manifest and keeps the matching theme-color', () => {
    const link = builtHtml.match(/<link[^>]*rel=["']manifest["'][^>]*>/i);
    assert.ok(link, 'built HTML must link the web app manifest');
    const href = link[0].match(/href=["']([^"']+)["']/i);
    assert.ok(href, `manifest link has no href: ${link[0]}`);
    assert.match(
      href[1],
      /^(\.\/|\/)?manifest\.webmanifest$/,
      `manifest link must be same-origin, got ${href[1]}`,
    );

    const themeMeta = builtHtml.match(/<meta[^>]*name=["']theme-color["'][^>]*>/i);
    assert.ok(themeMeta, 'built HTML must carry the theme-color meta');
    const content = themeMeta[0].match(/content=["']([^"']+)["']/i);
    assert.ok(content, `theme-color meta has no content: ${themeMeta[0]}`);
    assert.equal(
      content[1].toLowerCase(),
      String(manifest.theme_color).toLowerCase(),
      'theme-color meta must equal the manifest theme_color',
    );
  });

  it('REQ-F05-8: the production build injects a same-origin registration script', () => {
    const scriptTags = [...builtHtml.matchAll(/<script[^>]*>/gi)].map((match) => match[0]);
    const registration = scriptTags.filter(
      (tag) => /registerSW|serviceWorker/i.test(tag) || /registerSW\.js/i.test(tag),
    );
    assert.ok(
      registration.length >= 1,
      `built HTML must contain the injected registration script, tags: ${scriptTags.join(' ')}`,
    );
    for (const tag of registration) {
      const src = tag.match(/src=["']([^"']+)["']/i);
      if (!src) continue;
      assert.match(
        src[1],
        /^(\.\/|\/)?registerSW\.js$/,
        `registration script must be same-origin, got ${src[1]}`,
      );
      assert.equal(
        existsSync(path.join(distDir, src[1].replace(/^(\.\/|\/)/, ''))),
        true,
        `registration script ${src[1]} is not emitted next to index.html`,
      );
    }
  });

  it('REQ-F05-6: emits dist/sw.js as a real generated service worker', () => {
    assert.equal(existsSync(swPath), true, 'dist/sw.js is missing');
    assert.ok(swSource.length > 1_000, `dist/sw.js looks like a stub (${swSource.length} bytes)`);
    assert.match(swSource, /precacheAndRoute|PrecacheController/, 'sw.js has no precache call');
    assert.match(swSource, /workbox|Workbox/i, 'sw.js does not contain the Workbox runtime');
  });

  it('AC-F05-4: precache manifest includes index.html plus the built JS and CSS assets', () => {
    const urls = precacheUrls(swSource);
    assert.ok(urls.length > 0, `no precache urls found in sw.js: ${swSource.slice(0, 300)}`);
    assert.ok(
      urls.some((url) => url.replace(/^\.?\/?/, '') === 'index.html'),
      `precache must include index.html, got ${urls.join(', ')}`,
    );
    const jsEntries = urls.filter((url) => /assets\/[^/]+\.js$/.test(url));
    const cssEntries = urls.filter((url) => /assets\/[^/]+\.css$/.test(url));
    assert.ok(
      jsEntries.length >= 1,
      `precache must include a built JS asset, got ${urls.join(', ')}`,
    );
    assert.ok(
      cssEntries.length >= 1,
      `precache must include a built CSS asset, got ${urls.join(', ')}`,
    );
    for (const builtAsset of [...jsAssets(), ...cssAssets()]) {
      assert.ok(
        urls.some((url) => url.endsWith(builtAsset)),
        `precache is missing the emitted asset ${builtAsset}`,
      );
    }
  });

  it('AC-F05-4: no precache URL is an /api/ URL or a cross-origin URL', () => {
    const urls = precacheUrls(swSource);
    for (const url of urls) {
      assert.equal(/\/api(\/|$)/.test(url), false, `precache must not contain an API URL: ${url}`);
      assert.equal(
        /^(?:https?:)?\/\//i.test(url),
        false,
        `precache URL must be same-origin relative: ${url}`,
      );
    }
  });

  it('REQ-F05-10: the SW serves the SPA shell with navigateFallback and an /api/ denylist', () => {
    assert.match(
      swSource,
      /createHandlerBoundToURL\(\s*["']\/?index\.html["']\s*\)/,
      'sw.js must bind the navigation fallback to index.html',
    );
    assert.match(swSource, /NavigationRoute|navigationRoute/, 'sw.js must use a navigation route');
    const denylist = swSource.match(/denylist\s*:\s*\[([\s\S]*?)\]/);
    assert.ok(denylist, 'sw.js must carry a navigation denylist');
    assert.match(
      denylist[1],
      /api/,
      `the navigation denylist must cover /api/, got ${denylist[0]}`,
    );
  });

  it('REQ-F05-3/REQ-F05-11: the SW only uses NetworkOnly for API traffic and no caching strategy', () => {
    assert.match(swSource, /NetworkOnly/, 'sw.js must register the NetworkOnly handler');
    for (const forbidden of [
      'CacheFirst',
      'CacheOnly',
      'NetworkFirst',
      'StaleWhileRevalidate',
      'ExpirationPlugin',
      'CacheableResponsePlugin',
    ]) {
      assert.equal(
        swSource.includes(forbidden),
        false,
        `sw.js must not install the caching strategy "${forbidden}" (API is never cached)`,
      );
    }
    assert.equal(
      /backgroundSync|sync\s*:\s*\{/i.test(swSource),
      false,
      'background sync is out of scope (REQ-F05-11)',
    );
    assert.equal(
      /pushManager|showNotification/i.test(swSource),
      false,
      'push notifications are out of scope (REQ-F05-11)',
    );
  });

  it('security: sw.js has no external origin, no external importScripts and no eval-like pattern', () => {
    const code = stripComments(swSource);
    for (const pattern of [
      /https?:\/\//i,
      /fonts\.(googleapis|gstatic)/i,
      /\/\/cdn/i,
      /(^|[^.\w])eval\s*\(/,
      /\bnew\s+Function\s*\(/,
    ]) {
      assert.equal(pattern.test(code), false, `sw.js contains forbidden pattern ${pattern}`);
    }

    // `importScripts` is allowed only for same-origin chunks emitted next to sw.js
    // (vite-plugin-pwa splits the Workbox runtime into a local file).
    for (const match of code.matchAll(/\bimportScripts\s*\(([^)]*)\)/g)) {
      const argument = match[1];
      assert.equal(
        /(?:https?:)?\/\//i.test(argument),
        false,
        `sw.js must not import a cross-origin script: ${match[0]}`,
      );
      const literal = argument.match(/["']([^"']+\.js)["']/);
      if (!literal) continue;
      assert.equal(
        existsSync(path.join(distDir, literal[1].replace(/^\.?\//, ''))),
        true,
        `sw.js imports ${literal[1]}, which is not emitted next to sw.js`,
      );
    }

    // Any Workbox runtime chunk referenced by the worker must be served from
    // the same origin (an offline install cannot fetch it later).
    for (const match of swSource.matchAll(/["'](?:\.\/)?(workbox-[^"']+\.js)["']/g)) {
      assert.equal(
        existsSync(path.join(distDir, match[1])),
        true,
        `sw.js references ${match[1]}, which is not emitted next to sw.js`,
      );
    }
  });

  it('privacy: the manifest and precache carry no user data or secrets', () => {
    const manifestJson = JSON.stringify(manifest);
    assert.equal(
      /https?:\/\//i.test(manifestJson),
      false,
      'manifest references an external origin',
    );
    for (const key of ['user', 'email', 'token', 'secret', 'health', 'session', 'database']) {
      assert.equal(
        manifestJson.toLowerCase().includes(key),
        false,
        `manifest must not carry "${key}" data`,
      );
    }
    const urls = precacheUrls(swSource);
    for (const url of urls) {
      assert.equal(
        /user|template|session|health/i.test(url),
        false,
        `precache must not contain user-data paths: ${url}`,
      );
    }
  });

  it('REQ-F05-7: built HTML and CSS request no external origin', () => {
    assert.equal(/https?:\/\//i.test(builtHtml), false, 'built HTML contains an http(s) URL');
    for (const match of builtHtml.matchAll(/(?:src|href)\s*=\s*["']([^"']+)["']/gi)) {
      assert.equal(
        /^(?:https?:)?\/\//i.test(match[1]),
        false,
        `built HTML references an external origin: ${match[1]}`,
      );
    }
    const css = builtCss();
    assert.equal(
      /url\(\s*['"]?(?:https?:)?\/\//i.test(css),
      false,
      'built CSS loads an external resource',
    );
    assert.equal(
      /@import\s+(?:url\()?['"]?(?:https?:)?\/\//i.test(css),
      false,
      'built CSS imports an external stylesheet',
    );
  });

  it('the production build still emits the F03/F04 shell assets', () => {
    assert.equal(existsSync(distHtmlPath), true, 'dist/index.html is missing');
    assert.ok(jsAssets().length >= 1, 'no built JS asset');
    assert.ok(cssAssets().length >= 1, 'no built CSS asset');
    assert.match(builtHtml, /<div[^>]*id=["']root["'][^>]*>/i);
    assert.match(builtHtml, /<title>Running Coach<\/title>/);
  });
});
