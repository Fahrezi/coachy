/**
 * F05 — PWA icons (REQ-F05-4, AC-F05-2 source half).
 *
 * Asserts the two committed icons are real PNG files with exactly the declared
 * pixel dimensions (parsed from the IHDR chunk, not a filename guess) and that
 * `apps/web/public` ships no downloadable/third-party artwork.
 *
 * Run: node --test tests/f05/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { ICON_CONTRACT, publicDir, readPngInfo, readText, walkFiles } from './helpers.mjs';

describe('REQ-F05-4 committed PWA icons', () => {
  for (const icon of ICON_CONTRACT) {
    const sourcePath = path.join(publicDir, icon.src.replace(/^\//, ''));

    it(`${icon.src} exists under apps/web/public`, () => {
      assert.equal(existsSync(sourcePath), true, `${sourcePath} is missing`);
    });

    it(`AC-F05-2: ${icon.src} is a valid PNG of exactly ${icon.width}x${icon.height}`, () => {
      const info = readPngInfo(sourcePath);
      assert.equal(info.exists, true, `${icon.src} is missing`);
      assert.equal(info.isPng, true, `${icon.src} is not a PNG (bad signature/IHDR)`);
      assert.equal(info.width, icon.width, `${icon.src} width is ${info.width}`);
      assert.equal(info.height, icon.height, `${icon.src} height is ${info.height}`);
      assert.equal(info.hasIend, true, `${icon.src} is truncated (no IEND chunk)`);
      assert.ok(info.byteLength > 200, `${icon.src} is suspiciously small (${info.byteLength} B)`);
      assert.ok(
        info.byteLength < 512 * 1024,
        `${icon.src} is larger than 512 KiB (${info.byteLength} B)`,
      );
    });

    it(`${icon.src} is 8-bit RGBA/truecolour artwork suitable for maskable use`, () => {
      const info = readPngInfo(sourcePath);
      assert.equal(info.bitDepth, 8, `${icon.src} bit depth is ${info.bitDepth}`);
      assert.ok(
        [2, 6].includes(info.colorType),
        `${icon.src} colour type must be 2 (truecolour) or 6 (RGBA), got ${info.colorType}`,
      );
    });
  }

  it('the two icons are distinct files', () => {
    const a = readPngInfo(path.join(publicDir, 'icons/icon-192.png')).bytes;
    const b = readPngInfo(path.join(publicDir, 'icons/icon-512.png')).bytes;
    assert.equal(a.equals(b), false, 'the 192 and 512 icons must not be the same file');
  });
});

describe('REQ-F05-7 icons and public assets stay local', () => {
  it('apps/web/public contains no external URL in any text asset', () => {
    const textFiles = walkFiles(publicDir, ['.svg', '.txt', '.json', '.html', '.js', '.css']);
    for (const file of textFiles) {
      const text = readText(file);
      assert.equal(
        /https?:\/\//i.test(text),
        false,
        `${path.relative(publicDir, file)} references an external origin`,
      );
    }
  });

  it('apps/web/public carries no script or third-party html file', () => {
    const files = walkFiles(publicDir, ['.js', '.mjs', '.html', '.htm']);
    assert.deepEqual(files, [], `unexpected executable asset in public/: ${files.join(', ')}`);
  });

  it('the icons directory holds the two contract icons', () => {
    const iconsDir = path.join(publicDir, 'icons');
    assert.equal(existsSync(iconsDir), true, 'apps/web/public/icons is missing');
    const files = readdirSync(iconsDir).sort();
    for (const expected of ['icon-192.png', 'icon-512.png']) {
      assert.ok(files.includes(expected), `apps/web/public/icons/${expected} is missing`);
    }
  });
});
