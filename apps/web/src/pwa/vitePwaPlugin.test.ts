// @vitest-environment node
// Node environment: importing `vite` pulls in esbuild, whose realm check fails
// under the jsdom environment used by the rest of the `apps/web` project.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createServer, type ViteDevServer } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { PWA_THEME_COLOR } from './pwaConfig';

const webRoot = path.resolve(fileURLToPath(new URL('../..', import.meta.url)));
const viteConfigSource = readFileSync(path.join(webRoot, 'vite.config.ts'), 'utf8');

let server: ViteDevServer;
let devHtml: string;

describe('VitePWA wiring in vite.config.ts (REQ-F05-2, REQ-F05-5, REQ-F05-8, AC-F05-6)', () => {
  beforeAll(async () => {
    // Real Vite dev server (middleware mode: no port is opened) using the
    // project's own vite.config.ts, so the assertions run against the plugin
    // options this config actually passes to `VitePWA`.
    server = await createServer({
      root: webRoot,
      configFile: path.join(webRoot, 'vite.config.ts'),
      appType: 'custom',
      logLevel: 'silent',
      server: { middlewareMode: true, hmr: false },
      optimizeDeps: { noDiscovery: true, include: [] },
    });

    const rawHtml = readFileSync(path.join(webRoot, 'index.html'), 'utf8');
    devHtml = await server.transformIndexHtml('/index.html', rawHtml);
  }, 60_000);

  afterAll(async () => {
    await server?.close();
  });

  it('registers the vite-plugin-pwa plugins alongside React and Tailwind', () => {
    const names = server.config.plugins.map((plugin) => plugin.name);

    expect(names).toContain('vite-plugin-pwa');
    expect(names).toContain('vite-plugin-pwa:dev-sw');
    expect(names).toContain('vite:react-refresh');
    expect(names).toContain('@tailwindcss/vite:scan');
  });

  it('serves index.html in dev with no service worker registration and no manifest link', () => {
    expect(devHtml).toContain('<div id="root"></div>');
    expect(devHtml).not.toMatch(/serviceWorker/);
    expect(devHtml).not.toMatch(/registerSW/);
    expect(devHtml).not.toMatch(/vite-plugin-pwa:register/);
    expect(devHtml).not.toMatch(/rel=["']manifest["']/);
    expect(devHtml).not.toMatch(/manifest\.webmanifest/);
    expect(devHtml).not.toMatch(/\bsw\.js\b/);
    expect(devHtml).not.toMatch(/virtual:pwa-register/);
  });

  it('keeps the theme-color meta in the dev-served HTML, equal to the manifest theme_color', () => {
    const match = /<meta name="theme-color" content="([^"]+)"\s*\/?>/.exec(devHtml);

    expect(match?.[1]).toBe(PWA_THEME_COLOR);
  });

  it('passes the contract options to VitePWA', () => {
    // `registerType`, `injectRegister` and `devOptions` are not exposed on the
    // resolved plugin objects, so the option wiring is asserted on the config
    // source; the dev-server HTML above pins the resulting behaviour.
    expect(viteConfigSource).toContain("registerType: 'autoUpdate'");
    expect(viteConfigSource).toContain("injectRegister: 'auto'");
    expect(viteConfigSource).toContain('devOptions: { enabled: false }');
    expect(viteConfigSource).toContain('manifest: pwaManifest');
    expect(viteConfigSource).toContain('workbox: pwaWorkboxOptions');
    expect(viteConfigSource).toContain("from './src/pwa/pwaConfig'");
  });
});
