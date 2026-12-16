/**
 * F05 — No service worker in development (REQ-F05-8, AC-F05-6).
 *
 * Starts the real Vite dev server in middleware mode (no port, no network) and
 * asks it to transform `apps/web/index.html` exactly as it would serve it in
 * dev. The transformed HTML must carry no service-worker registration, which is
 * what `devOptions.enabled === false` means for the user-visible app.
 *
 * Run: node --test tests/f05/*.test.mjs
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { pathToFileURL } from 'node:url';
import { webDir } from './helpers.mjs';

let server;
let devHtml = '';
let devError = null;

const indexHtmlPath = path.join(webDir, 'index.html');

describe('REQ-F05-8 / AC-F05-6 no service worker registration in dev', () => {
  before(async () => {
    try {
      const requireFromWeb = createRequire(path.join(webDir, 'package.json'));
      const vite = await import(pathToFileURL(requireFromWeb.resolve('vite')).href);
      server = await vite.createServer({
        configFile: path.join(webDir, 'vite.config.ts'),
        root: webDir,
        mode: 'development',
        logLevel: 'silent',
        appType: 'custom',
        server: { middlewareMode: true, hmr: false, watch: null },
      });
      devHtml = await server.transformIndexHtml('/index.html', readFileSync(indexHtmlPath, 'utf8'));
    } catch (error) {
      devError = error;
    }
  });

  after(async () => {
    if (server) await server.close();
  });

  it('the dev server transforms index.html without error', () => {
    assert.equal(devError, null, `Vite dev server failed: ${devError && devError.stack}`);
    assert.ok(devHtml.length > 0, 'dev-served HTML is empty');
  });

  it('dev-served HTML contains no service worker registration code', () => {
    for (const pattern of [/serviceWorker/i, /registerSW/i, /virtual:pwa-register/i]) {
      assert.equal(
        pattern.test(devHtml),
        false,
        `dev HTML must not reference ${pattern}: ${devHtml.slice(0, 400)}`,
      );
    }
  });

  it('dev-served HTML keeps the shell contract (lang, viewport, title, #root, entry module)', () => {
    assert.match(devHtml, /<html[^>]*\blang=["']en["']/i);
    assert.match(devHtml, /<meta[^>]*name=["']viewport["'][^>]*>/i);
    assert.match(devHtml, /<title>Running Coach<\/title>/);
    assert.match(devHtml, /<div[^>]*id=["']root["'][^>]*>/i);
    assert.match(devHtml, /<script[^>]*type=["']module["'][^>]*src=["'][^"']*src\/main\.tsx["']/i);
  });

  it('dev-served HTML keeps the theme-color meta from index.html (REQ-F05-5)', () => {
    const meta = devHtml.match(/<meta[^>]*name=["']theme-color["'][^>]*>/i);
    assert.ok(meta, 'theme-color meta must survive the dev transform');
    assert.match(meta[0], /content=["']#[0-9a-fA-F]{6}["']/i);
  });
});
