/**
 * Phase 11 F03 — no-network proof over the built `apps/web/dist/**` artifact (AC-F03-6;
 * REQ-F03-8; DR-133 B5).
 *
 * Runs the root `pnpm build` once (sequential with the other build-bearing suites, B-03-05),
 * then scans the artifact:
 * - the built JS bundle carries exactly one API endpoint, the same-origin `/api/health`, and
 *   no AI/coach route, no second endpoint, no external-origin fetch target and no alternate
 *   transport;
 * - built HTML/CSS/manifest/registration carry no external origin;
 * - the service worker runtime rules stay the Phase 01 set: NetworkOnly for `/api/`, no caching
 *   strategy, no `/api/` precache, the same-origin registration at scope `/`.
 */

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { before, describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');
const distDir = path.join(repoRoot, 'apps', 'web', 'dist');
const assetsDir = path.join(distDir, 'assets');

const htmlPath = path.join(distDir, 'index.html');
const manifestPath = path.join(distDir, 'manifest.webmanifest');
const swPath = path.join(distDir, 'sw.js');
const registerPath = path.join(distDir, 'registerSW.js');

function readText(file) {
  return readFileSync(file, 'utf8');
}

function listFiles(dir, prefix = '') {
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const relative = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
      return entry.isDirectory() ? listFiles(path.join(dir, entry.name), relative) : [relative];
    })
    .sort();
}

let build = null;

function readBundle() {
  if (!existsSync(assetsDir)) {
    return '';
  }
  return readdirSync(assetsDir)
    .filter((name) => name.endsWith('.js'))
    .sort()
    .map((name) => readText(path.join(assetsDir, name)))
    .join('\n');
}

function readCss() {
  if (!existsSync(assetsDir)) {
    return '';
  }
  return readdirSync(assetsDir)
    .filter((name) => name.endsWith('.css'))
    .sort()
    .map((name) => readText(path.join(assetsDir, name)))
    .join('\n');
}

describe('AC-F03-6 — no network beyond same-origin /api/health in the built dist', () => {
  before(() => {
    build = spawnSync('pnpm', ['build'], {
      cwd: repoRoot,
      encoding: 'utf8',
      timeout: 120_000,
      maxBuffer: 20 * 1024 * 1024,
    });
  });

  it('pnpm build exits 0 from the repo root and emits the built artifact', () => {
    assert.equal(
      build?.status,
      0,
      `pnpm build failed: ${build?.stderr ?? ''}\n${build?.stdout ?? ''}`,
    );
    for (const file of ['index.html', 'manifest.webmanifest', 'registerSW.js', 'sw.js']) {
      assert.equal(existsSync(path.join(distDir, file)), true, `dist/${file} is missing`);
    }
    assert.ok(
      existsSync(assetsDir) && listFiles(assetsDir).some((name) => name.endsWith('.js')),
      'dist/assets must carry a built JS bundle',
    );
  });

  it('the built JS bundle ships /api/health as the only API endpoint and no AI/coach route', () => {
    const bundle = readBundle();
    assert.ok(bundle.length > 0, 'the built JS bundle is empty');

    const endpoints = [
      ...new Set([...bundle.matchAll(/\/api\/[A-Za-z0-9_/-]*/g)].map((match) => match[0])),
    ];
    assert.deepStrictEqual(endpoints, ['/api/health'], `built endpoints: ${endpoints.join(', ')}`);
    assert.equal(
      bundle.split('/api/health').length - 1,
      1,
      '/api/health must appear exactly once in the built bundle',
    );

    for (const forbidden of [
      '/api/ai',
      '/api/coach',
      '/api/chat',
      '/api/me',
      '/api/templates',
      '/api/strava',
      '/api/reviews',
      '/coach/token',
      '/ai',
      '/coach',
    ]) {
      assert.equal(
        bundle.includes(forbidden),
        false,
        `built bundle must not contain "${forbidden}"`,
      );
    }
    for (const provider of ['openai', 'anthropic', 'gemini', 'generativelanguage', 'api.openai']) {
      assert.equal(
        bundle.toLowerCase().includes(provider),
        false,
        `built bundle must not mention AI provider "${provider}"`,
      );
    }
  });

  it('the built bundle makes no external-origin fetch and uses no alternate transport', () => {
    const bundle = readBundle();
    for (const transport of [
      'XMLHttpRequest',
      'WebSocket',
      'EventSource',
      'sendBeacon',
      'importScripts',
    ]) {
      assert.equal(
        bundle.includes(transport),
        false,
        `built bundle must not reference ${transport}`,
      );
    }

    const fetchArgs = [...bundle.matchAll(/fetch\(([^)]{0,160})/g)].map((match) => match[1]);
    assert.ok(fetchArgs.length >= 1, 'expected at least the health fetch in the built bundle');
    for (const arg of fetchArgs) {
      assert.equal(
        /https?:\/\//i.test(arg),
        false,
        `a fetch call targets an external origin: fetch(${arg})`,
      );
    }
    assert.equal(
      /serviceWorker\.register|navigator\.serviceWorker/.test(bundle),
      false,
      'the app bundle must not register a service worker; the plugin-injected registerSW does',
    );
  });

  it('built HTML, CSS, manifest and registration carry no external origin', () => {
    const html = readText(htmlPath);
    const css = readCss();
    const manifest = readText(manifestPath);
    const registration = readText(registerPath);

    assert.equal(/https?:\/\//i.test(html), false, 'built HTML contains an http(s) URL');
    assert.equal(
      /url\(\s*['"]?(?:https?:)?\/\//i.test(css),
      false,
      'built CSS loads an external URL',
    );
    assert.equal(
      /@import\s+(?:url\()?['"]?(?:https?:)?\/\//i.test(css),
      false,
      'built CSS imports an external stylesheet',
    );
    assert.equal(/https?:\/\//i.test(manifest), false, 'manifest references an external origin');
    assert.equal(
      /https?:\/\//i.test(registration),
      false,
      'registerSW references an external origin',
    );

    for (const match of html.matchAll(/(?:href|src)=["']([^"']+)["']/gi)) {
      const target = match[1];
      assert.equal(
        /^(?:https?:)?\/\//i.test(target),
        false,
        `built HTML references an external origin: ${target}`,
      );
    }

    assert.equal(
      (registration.match(/serviceWorker\.register\(/g) ?? []).length,
      1,
      'dist/registerSW.js must call serviceWorker.register exactly once',
    );
    assert.match(
      registration,
      /serviceWorker\.register\(\s*['"]\/sw\.js['"]\s*,\s*\{\s*scope:\s*['"]\/['"]\s*\}\s*\)/,
      'the injected registration must register the same-origin /sw.js at scope /',
    );
  });

  it('the service worker keeps the Phase 01 runtime rules: NetworkOnly /api/, no caching strategy, no /api/ precache', () => {
    const swRaw = readText(swPath);
    const sw = swRaw;
    const precacheUrls = [...swRaw.matchAll(/url\s*:\s*["']([^"']+)["']/g)].map(
      (match) => match[1],
    );

    assert.match(sw, /NetworkOnly/, 'sw.js must register NetworkOnly for API traffic');
    for (const forbidden of [
      'CacheFirst',
      'CacheOnly',
      'NetworkFirst',
      'StaleWhileRevalidate',
      'ExpirationPlugin',
    ]) {
      assert.equal(
        sw.includes(forbidden),
        false,
        `sw.js must not use caching strategy "${forbidden}"`,
      );
    }
    assert.equal(/https?:\/\//i.test(sw), false, 'sw.js must not reference an external origin');
    assert.ok(precacheUrls.length > 0, 'sw.js must carry the precache manifest');
    for (const url of precacheUrls) {
      assert.equal(/\/api(\/|$)/.test(url), false, `precache must not include an API URL: ${url}`);
      assert.equal(
        /^(?:https?:)?\/\//i.test(url),
        false,
        `precache URL must be same-origin: ${url}`,
      );
    }
    assert.match(
      sw,
      /denylist\s*:\s*\[[\s\S]*?api[\s\S]*?\]/,
      'the navigation denylist must cover /api/',
    );
  });
});
