/**
 * F04 — Vite dev proxy contract (REQ-F04-6, AC-F04-9).
 *
 * Loads the real `apps/web/vite.config.ts` through Vite's own
 * `loadConfigFromFile` (dev/serve mode) and asserts
 * `server.proxy['/api'] = { target: 'http://127.0.0.1:8787', changeOrigin: false }`.
 *
 * Run: node --test tests/f04/*.test.mjs
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import { before, describe, it } from 'node:test';
import { pathToFileURL } from 'node:url';
import { readText, webDir } from './helpers.mjs';

const PROXY_PATH = '/api';
const PROXY_TARGET = 'http://127.0.0.1:8787';

let loaded;
let config;
const viteConfigText = readText(path.join(webDir, 'vite.config.ts'));

async function loadViteConfig() {
  const requireFromWeb = createRequire(path.join(webDir, 'package.json'));
  const viteEntry = requireFromWeb.resolve('vite');
  const vite = await import(pathToFileURL(viteEntry).href);
  const result = await vite.loadConfigFromFile(
    { command: 'serve', mode: 'development' },
    path.join(webDir, 'vite.config.ts'),
    webDir,
  );
  return result;
}

describe('REQ-F04-6 Vite dev proxy for /api (AC-F04-9)', () => {
  before(async () => {
    loaded = await loadViteConfig();
    config = loaded?.config;
  });

  it('vite.config.ts loads as a valid Vite config in dev mode', () => {
    assert.ok(loaded, 'loadConfigFromFile returned nothing');
    assert.ok(config, 'vite.config.ts did not produce a config object');
    assert.ok(Array.isArray(config.plugins), 'vite.config.ts must still register its plugins');
    assert.ok(config.plugins.length >= 2, 'React and Tailwind plugins must remain registered');
  });

  it('declares the /api proxy entry and no other proxy path', () => {
    const proxy = config.server?.proxy;
    assert.ok(proxy && typeof proxy === 'object', 'server.proxy must be configured');
    assert.deepEqual(
      Object.keys(proxy),
      [PROXY_PATH],
      `server.proxy must contain only the /api entry, got ${JSON.stringify(Object.keys(proxy))}`,
    );
  });

  it('targets http://127.0.0.1:8787 with changeOrigin false', () => {
    const entry = config.server.proxy[PROXY_PATH];
    assert.equal(typeof entry, 'object', 'the /api proxy entry must be an object');
    assert.equal(entry.target, PROXY_TARGET, 'proxy target must be the contract API port');
    assert.equal(
      entry.changeOrigin,
      false,
      'changeOrigin must be the literal false (the Worker is same-host dev only)',
    );
  });

  it('does not rewrite, bypass or otherwise redirect the proxied request', () => {
    const entry = config.server.proxy[PROXY_PATH];
    for (const key of ['rewrite', 'bypass', 'router', 'configure', 'ws', 'headers']) {
      assert.equal(entry[key], undefined, `proxy entry must not define "${key}" (out of contract)`);
    }
  });

  it('keeps the proxy target as a literal, not environment-driven config', () => {
    assert.equal(
      /process\.env|import\.meta\.env/.test(viteConfigText),
      false,
      'vite.config.ts must not read environment variables (no env-driven proxy target)',
    );
    assert.match(viteConfigText, /\/api/);
    assert.match(viteConfigText, /http:\/\/127\.0\.0\.1:8787/);
  });
});
