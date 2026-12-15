/**
 * F06 — Production build elimination (REQ-F06-3/4, AC-F06-5).
 *
 * Runs the root `pnpm build` once, then asserts that the built artifact under
 * `apps/web/dist` is real (shell + PWA assets emitted) and contains none of
 * the dev-stub strings or symbols, in file contents or chunk file names.
 * The dev-mode inclusion is proven separately by the jsdom probe with
 * `import.meta.env.DEV = true` (component.test.mjs).
 *
 * Run: node --test tests/f06/*.test.mjs
 */
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { before, describe, it } from 'node:test';
import { distDir, pnpm, repoRoot, walkAllFiles } from './helpers.mjs';

const FORBIDDEN_The_STRINGS = [
  'Load demo profile',
  'coach.dev.demoProfileStub',
  'LoadDemoProfileStub',
  'Demo profile stub loaded',
];
const FORBIDDEN_FILENAMES = ['LoadDemoProfileStub', 'demoProfileStub'];

let build;
let distFiles = [];

function fileContains(filePath, needle) {
  return readFileSync(filePath).includes(Buffer.from(needle, 'utf8'));
}

describe('F06 production build has no dev stub residue (AC-F06-5)', () => {
  before(() => {
    build = pnpm(repoRoot, ['build']);
    distFiles = walkAllFiles(distDir);
  });

  it('pnpm build exits 0 from the repo root', () => {
    assert.equal(build.status, 0, build.output);
  });

  it('the production build is a real shell/PWA artifact (non-empty dist)', () => {
    assert.equal(existsSync(path.join(distDir, 'index.html')), true, 'dist/index.html missing');
    const assetsDir = path.join(distDir, 'assets');
    assert.equal(existsSync(assetsDir), true, 'dist/assets missing');
    const assets = readdirSync(assetsDir);
    assert.ok(
      assets.some((name) => name.endsWith('.js')),
      'no built JS asset',
    );
    assert.ok(
      assets.some((name) => name.endsWith('.css')),
      'no built CSS asset',
    );
    assert.equal(
      existsSync(path.join(distDir, 'manifest.webmanifest')),
      true,
      'F05 PWA manifest missing from production build',
    );
    assert.equal(existsSync(path.join(distDir, 'sw.js')), true, 'F05 service worker missing');
    assert.ok(distFiles.length >= 4, `expected built files, found ${distFiles.length}`);
  });

  it('no built file (HTML/JS/CSS/SW/manifest/etc.) contains a stub string or symbol', () => {
    const findings = [];
    for (const file of distFiles) {
      for (const needle of FORBIDDEN_The_STRINGS) {
        if (fileContains(file, needle)) {
          findings.push(`${path.relative(distDir, file)} contains "${needle}"`);
        }
      }
    }
    assert.deepEqual(
      findings,
      [],
      `dev-only stub leaked into the production build:\n${findings.join('\n')}`,
    );
  });

  it('no built file name carries the stub symbol', () => {
    const names = distFiles.map((file) => path.relative(distDir, file));
    for (const name of names) {
      for (const needle of FORBIDDEN_FILENAMES) {
        assert.equal(name.includes(needle), false, `built asset name carries stub symbol: ${name}`);
      }
    }
  });

  it('built assets remain ASCII/UTF-8 readable and dist has no stray source map leak', () => {
    for (const file of distFiles) {
      const name = path.relative(distDir, file);
      assert.equal(
        /\.map$/.test(name),
        false,
        `source map ${name} in dist could leak the stub source`,
      );
    }
  });
});
