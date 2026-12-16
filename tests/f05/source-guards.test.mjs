/**
 * F05 — Static source guards (REQ-F05-7, REQ-F05-8; AC-F05-8, security row).
 *
 * Scans `apps/web/src`, `apps/web/index.html` and `apps/web/public` for
 * external origins, service-worker registration in source, environment/secret
 * reads and non-deterministic manifest values.
 *
 * Run: node --test tests/f05/*.test.mjs
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  publicDir,
  readText,
  relativeToRepo,
  runPwaConfigProbe,
  sourceFiles,
  stripComments,
  walkFiles,
  webDir,
} from './helpers.mjs';

const production = sourceFiles().map((file) => {
  const raw = readText(file);
  return { file, relative: relativeToRepo(file), raw, text: stripComments(raw) };
});

const pwaConfigSource = 'apps/web/src/pwa/pwaConfig.ts';

function findPwaSource() {
  const found = production.find((source) => source.relative === pwaConfigSource);
  assert.ok(found, `${pwaConfigSource} must exist`);
  return found;
}

describe('REQ-F05-7 no external origin in web source, index.html or public/', () => {
  it('production source under apps/web/src contains no http(s) URL', () => {
    for (const source of production) {
      assert.equal(
        /https?:\/\//i.test(source.raw),
        false,
        `external-origin URL in ${source.relative}`,
      );
      assert.equal(/\/\/cdn/i.test(source.raw), false, `CDN URL in ${source.relative}`);
    }
  });

  it('index.html contains no external origin, hosted font or CDN reference', () => {
    const html = readText(path.join(webDir, 'index.html'));
    assert.equal(/https?:\/\//i.test(html), false, 'index.html contains an http(s) URL');
    assert.equal(/fonts\.(googleapis|gstatic)/i.test(html), false, 'index.html loads hosted fonts');
    assert.equal(/\/\/cdn/i.test(html), false, 'index.html references a CDN');
  });

  it('no external origin is embedded in the committed icon files', () => {
    for (const file of walkFiles(publicDir, ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico'])) {
      const bytes = readText(file);
      assert.equal(
        /https?:\/\//i.test(bytes),
        false,
        `${path.relative(publicDir, file)} embeds an external URL`,
      );
    }
  });

  it('the manifest carries no analytics or third-party origin', () => {
    const source = findPwaSource().text;
    for (const pattern of [
      /google-analytics|gtag|plausible|posthog|segment/i,
      /fonts\.(googleapis|gstatic)/i,
      /cloudflareinsights/i,
    ]) {
      assert.equal(pattern.test(source), false, `third-party reference ${pattern} in pwaConfig.ts`);
    }
  });
});

describe('REQ-F05-8 registration lives in the build, not in hand-written source', () => {
  it('no production source file registers a service worker', () => {
    for (const source of production) {
      for (const pattern of [/serviceWorker/i, /registerSW/i, /virtual:pwa-register/i]) {
        assert.equal(
          pattern.test(source.text),
          false,
          `${pattern} found in ${source.relative}: registration must be injected by the build`,
        );
      }
    }
  });

  it('main.tsx does not import the PWA register helper', () => {
    const main = production.find((source) => source.relative === 'apps/web/src/main.tsx');
    assert.ok(main, 'apps/web/src/main.tsx must exist');
    assert.equal(/pwa-register|registerSW|serviceWorker/i.test(main.text), false);
  });

  it('the PWA module contains no fetch, storage or network API', () => {
    const source = findPwaSource().text;
    for (const pattern of [
      { name: 'fetch()', regex: /(^|[^.\w])fetch\s*\(/ },
      /\bXMLHttpRequest\b/,
      /\blocalStorage\b/,
      /\bsessionStorage\b/,
      /\bindexedDB\b/,
      /\bsendBeacon\b/,
      /\bWebSocket\b/,
      /document\.cookie/,
    ]) {
      const regex = pattern.regex ?? pattern;
      assert.equal(regex.test(source), false, `${pattern.name ?? regex} in pwaConfig.ts`);
    }
  });
});

describe('security: pwaConfig is deterministic and free of secrets', () => {
  it('pwaConfig reads no environment variable, secret or credential', () => {
    const source = findPwaSource().text;
    for (const pattern of [
      /import\.meta\.env/,
      /process\.env/,
      /DATABASE|API_KEY|TOKEN|SECRET|PASSWORD/i,
      /wrangler/i,
    ]) {
      assert.equal(pattern.test(source), false, `pwaConfig.ts must not reference ${pattern}`);
    }
  });

  it('pwaConfig uses no clock, randomness or I/O (pure module)', () => {
    const source = findPwaSource().text;
    for (const pattern of [
      /Date\.now/,
      /new\s+Date\s*\(/,
      /Math\.random/,
      /node:fs|from\s+['"]fs['"]/,
      /readFile|writeFile/,
    ]) {
      assert.equal(pattern.test(source), false, `pwaConfig.ts must not use ${pattern}`);
    }
  });

  it('pwaConfig and index.html contain no console output or eval-like sink', () => {
    const sources = [
      findPwaSource(),
      { relative: 'apps/web/index.html', text: readText(path.join(webDir, 'index.html')) },
    ];
    for (const source of sources) {
      for (const pattern of [/console\./, /\beval\s*\(/, /new\s+Function\s*\(/]) {
        assert.equal(pattern.test(source.text), false, `${pattern} found in ${source.relative}`);
      }
    }
  });

  it('AGENTS.md: no explicit `any` in the F05 module', () => {
    const source = findPwaSource().text;
    for (const pattern of [/:\s*any\b/, /\bas\s+any\b/, /<any>/, /\bany\[\]/]) {
      assert.equal(pattern.test(source), false, `\`any\` usage in pwaConfig.ts`);
    }
  });
});

describe('REQ-F05-5 index.html theme-color and shell metadata', () => {
  const html = readText(path.join(webDir, 'index.html'));

  it('declares exactly one theme-color meta with a 6-digit hex value', () => {
    const metas = [...html.matchAll(/<meta[^>]*name=["']theme-color["'][^>]*>/gi)];
    assert.equal(
      metas.length,
      1,
      `index.html must have exactly one theme-color meta (${metas.length})`,
    );
    const content = metas[0][0].match(/content=["']([^"']+)["']/i);
    assert.ok(content, `theme-color meta has no content: ${metas[0][0]}`);
    assert.match(content[1], /^#[0-9a-fA-F]{6}$/);
  });

  it('keeps the responsive viewport meta, title and #root mount', () => {
    const viewport = html.match(/<meta[^>]*name=["']viewport["'][^>]*>/i);
    assert.ok(viewport, 'viewport meta is required');
    assert.match(viewport[0], /width=device-width/i);
    assert.match(html, /<title>Running Coach<\/title>/);
    assert.match(html, /<div[^>]*id=["']root["'][^>]*>/i);
  });

  it('the theme-color meta value equals the manifest theme_color', () => {
    const manifest = runPwaConfigProbe().report.manifest;
    assert.ok(manifest, 'pwaConfig.ts must export pwaManifest');
    const meta = html.match(/<meta[^>]*name=["']theme-color["'][^>]*>/i);
    assert.ok(meta, 'index.html must declare the theme-color meta');
    const content = meta[0].match(/content=["']([^"']+)["']/i);
    assert.ok(content, `theme-color meta has no content: ${meta[0]}`);
    assert.equal(
      content[1].toLowerCase(),
      String(manifest.theme_color).toLowerCase(),
      'index.html theme-color must equal pwaManifest.theme_color',
    );
  });
});
