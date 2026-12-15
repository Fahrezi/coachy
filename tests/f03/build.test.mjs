/**
 * F03 — Build output contract (AC-F03-5, AC-F03-6, AC-F03-9).
 *
 * Runs the root `pnpm build` once, then inspects `apps/web/dist`:
 *  - dist/index.html plus at least one JS and one CSS asset (AC-F03-5),
 *  - Tailwind utility classes are present in the built CSS (AC-F03-5),
 *  - built HTML/CSS reference no external origin (AC-F03-6),
 *  - no F04/F05/F06 artifacts leak into the F03 build (scope guard).
 *
 * Run: node --test --test-concurrency=1 tests/f03/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { before, describe, it } from 'node:test';
import { pnpm, repoRoot, webDir } from './helpers.mjs';

const distDir = path.join(webDir, 'dist');
const assetsDir = path.join(distDir, 'assets');

let buildResult;
let builtHtml = '';
let builtAssets = [];
let jsAssets = [];
let cssAssets = [];

describe('F03 build output (AC-F03-5/6)', () => {
  before(() => {
    buildResult = pnpm(repoRoot, ['build']);
    if (existsSync(path.join(distDir, 'index.html'))) {
      builtHtml = readFileSync(path.join(distDir, 'index.html'), 'utf8');
    }
    if (existsSync(assetsDir)) {
      builtAssets = readdirSync(assetsDir).sort();
      jsAssets = builtAssets.filter((name) => name.endsWith('.js'));
      cssAssets = builtAssets.filter((name) => name.endsWith('.css'));
    }
  });

  it('AC-F03-9: pnpm build exits 0 from the repo root', () => {
    assert.equal(buildResult.status, 0, buildResult.output);
  });

  it('AC-F03-5: emits dist/index.html plus at least one JS and one CSS asset', () => {
    assert.equal(existsSync(path.join(distDir, 'index.html')), true, 'dist/index.html missing');
    assert.ok(jsAssets.length >= 1, `expected a JS asset, assets: ${builtAssets.join(', ')}`);
    assert.ok(cssAssets.length >= 1, `expected a CSS asset, assets: ${builtAssets.join(', ')}`);
  });

  it('AC-F03-5: built index.html keeps lang, viewport, title, #root and local assets', () => {
    assert.match(builtHtml, /<html[^>]*\blang=["']en["']/i);
    const viewport = builtHtml.match(/<meta[^>]*name=["']viewport["'][^>]*>/i);
    assert.ok(viewport, 'built HTML must keep the viewport meta');
    assert.match(viewport[0], /width=device-width/i);
    assert.match(viewport[0], /initial-scale=1(\.0)?\b/i);
    const title = builtHtml.match(/<title>([\s\S]*?)<\/title>/i);
    assert.ok(title, 'built HTML must keep the title');
    assert.equal(title[1].trim(), 'Running Coach');
    assert.match(builtHtml, /<div[^>]*id=["']root["'][^>]*>/i);
    const scriptTags = [...builtHtml.matchAll(/<script[^>]*>/gi)].map((match) => match[0]);
    assert.ok(scriptTags.length >= 1, 'built HTML must load a JS entry script');
    // QA adaptation (F05): REQ-F05-2 / REQ-F05-5 make vite-plugin-pwa inject one
    // classic registration script into the production build. It is neither
    // `type="module"` nor an `assets/*.js` bundle, so it is split out here and
    // pinned by its own assertions below; every other script tag keeps the
    // original F03 rules unchanged.
    const registrationTags = scriptTags.filter(
      (tag) =>
        /id=["']vite-plugin-pwa:register-sw["']/i.test(tag) ||
        /src=["'](?:\.\/|\/)?registerSW\.js["']/i.test(tag),
    );
    const moduleScriptTags = scriptTags.filter((tag) => !registrationTags.includes(tag));
    assert.ok(moduleScriptTags.length >= 1, 'built HTML must load the module entry script');
    for (const tag of moduleScriptTags) {
      assert.match(tag, /type=["']module["']/i, `built script tag must be a module: ${tag}`);
      const src = tag.match(/src=["']([^"']+)["']/i);
      assert.ok(src, `built script tag must reference a built asset: ${tag}`);
      assert.match(
        src[1],
        /^(\.\/|\/)?assets\/.+\.js$/,
        `built script must point at a local asset, got ${src[1]}`,
      );
    }
    // Pinning assertion for the F05 exception: exactly one injected
    // registration script, same-origin, and its file is actually emitted.
    assert.equal(
      registrationTags.length,
      1,
      `expected exactly one vite-plugin-pwa registration script, got: ${
        registrationTags.join(' ') || 'none'
      }`,
    );
    const registrationSrc = registrationTags[0].match(/src=["']([^"']+)["']/i);
    assert.ok(registrationSrc, `registration script must have a local src: ${registrationTags[0]}`);
    assert.match(
      registrationSrc[1],
      /^(\.\/|\/)?registerSW\.js$/,
      `registration script must be same-origin, got ${registrationSrc[1]}`,
    );
    assert.equal(
      existsSync(path.join(distDir, 'registerSW.js')),
      true,
      'dist/registerSW.js must be emitted next to the injected script tag',
    );
    for (const cssAsset of cssAssets) {
      assert.ok(
        builtHtml.includes(cssAsset),
        `built HTML must reference the CSS asset ${cssAsset}`,
      );
    }
  });

  it('AC-F03-6: built index.html contains no external-origin URL', () => {
    assert.equal(/https?:\/\//i.test(builtHtml), false, 'built HTML contains an http(s) URL');
    assert.equal(/\/\/cdn/i.test(builtHtml), false, 'built HTML references a CDN');
    const urls = [...builtHtml.matchAll(/(?:src|href)\s*=\s*["']([^"']+)["']/gi)].map(
      (match) => match[1],
    );
    for (const url of urls) {
      assert.equal(
        /^(?:https?:)?\/\//i.test(url),
        false,
        `built HTML references an external origin: ${url}`,
      );
    }
  });

  it('AC-F03-5: built CSS carries the Tailwind utilities used by the shell (.flex)', () => {
    assert.ok(cssAssets.length >= 1, 'no CSS asset to inspect');
    const css = cssAssets
      .map((name) => readFileSync(path.join(assetsDir, name), 'utf8'))
      .join('\n');
    assert.match(css, /\.flex\s*\{/, 'built CSS must contain the Tailwind .flex utility');
    assert.match(
      css,
      /\.(?:min-h-|py-|px-|p-|w-full|gap-|items-center)/,
      'built CSS must carry shell layout utilities',
    );
    assert.ok(css.length > 500, `built CSS looks empty (${css.length} bytes)`);
  });

  it('AC-F03-6: built CSS has no external-origin resource reference', () => {
    const css = cssAssets
      .map((name) => readFileSync(path.join(assetsDir, name), 'utf8'))
      .join('\n');
    assert.equal(
      /url\(\s*['"]?(?:https?:)?\/\//i.test(css),
      false,
      'built CSS loads a resource from an external origin',
    );
    assert.equal(
      /@import\s+(?:url\()?['"]?(?:https?:)?\/\//i.test(css),
      false,
      'built CSS imports an external stylesheet',
    );
    assert.equal(/\/\/cdn/i.test(css), false, 'built CSS references a CDN');
  });

  it('AC-F03-6 literal: built CSS contains no http(s) URL at all', () => {
    const offenders = [];
    for (const name of cssAssets) {
      const css = readFileSync(path.join(assetsDir, name), 'utf8');
      for (const match of css.matchAll(/[^\s"'()]*(?:https?:\/\/)[^\s"'()]*/g)) {
        offenders.push(`${name}: ${match[0].slice(0, 160)}`);
      }
    }
    assert.deepEqual(offenders, [], 'built CSS contains http(s) URLs (AC-F03-6 is literal)');
  });

  it('F05 PWA artifacts are in the build and the F06 demo stub is still absent', () => {
    // QA adaptation (F05 verification): F05 legitimately introduces the PWA
    // manifest, service worker and icons this guard used to exclude
    // (`REQ-F05-6`). The three "must not exist" assertions are replaced — not
    // dropped — by positive existence checks plus a same-origin/registration
    // pinning assertion below; the F06 demo-stub guard is unchanged.
    for (const artifact of [
      'manifest.webmanifest',
      'sw.js',
      'registerSW.js',
      'icons/icon-192.png',
      'icons/icon-512.png',
    ]) {
      assert.equal(
        existsSync(path.join(distDir, artifact)),
        true,
        `dist/${artifact} must be emitted by the F05 production build`,
      );
    }
    const bundle = [...jsAssets, ...cssAssets]
      .map((name) => readFileSync(path.join(assetsDir, name), 'utf8'))
      .join('\n');
    // QA adaptation (F04 verification): `/api/health` used to be listed here as
    // an F04 scope guard. F04 legitimately ships it, so it is asserted
    // positively in the next test instead of being dropped from coverage.
    for (const forbidden of ['Load demo profile', 'coach.dev.demoProfileStub']) {
      assert.equal(
        bundle.includes(forbidden),
        false,
        `built assets must not contain "${forbidden}" (later feature)`,
      );
    }
    // The app bundle itself still must not hand-roll a registration; the only
    // registration site is the plugin-injected dist/registerSW.js, pinned here.
    assert.equal(
      /serviceWorker\.register|navigator\.serviceWorker/.test(bundle),
      false,
      'the app bundle must not register a service worker; registration is the injected registerSW.js',
    );
    const registerScript = readFileSync(path.join(distDir, 'registerSW.js'), 'utf8');
    assert.equal(
      (registerScript.match(/serviceWorker\.register\(/g) ?? []).length,
      1,
      'dist/registerSW.js must call serviceWorker.register exactly once',
    );
    assert.match(
      registerScript,
      /serviceWorker\.register\(\s*['"]\/sw\.js['"]\s*,\s*\{\s*scope:\s*['"]\/['"]\s*\}\s*\)/,
      'the injected registration must register the same-origin /sw.js at scope /',
    );
    assert.equal(
      /https?:\/\//i.test(registerScript),
      false,
      'registerSW.js must not reference an external origin',
    );
  });

  it('F04: the bundle ships the single same-origin /api/health endpoint and no other API path', () => {
    const bundle = [...jsAssets, ...cssAssets]
      .map((name) => readFileSync(path.join(assetsDir, name), 'utf8'))
      .join('\n');

    assert.ok(
      bundle.includes('/api/health'),
      'the built bundle must carry the relative /api/health endpoint (REQ-F04-1)',
    );
    assert.equal(
      bundle.split('/api/health').length - 1,
      1,
      'the health endpoint must appear exactly once in the built assets',
    );
    for (const other of [
      '/api/me',
      '/api/templates',
      '/api/strava',
      '/api/reviews',
      '/coach/token',
    ]) {
      assert.equal(
        bundle.includes(other),
        false,
        `built assets must not contain the out-of-scope endpoint "${other}"`,
      );
    }
  });
});
