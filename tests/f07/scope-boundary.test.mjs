/**
 * F07 — Scope boundary: no Playwright/e2e installation or extra scripts.
 *
 * REQ-F07-7 / Scope Out: no real e2e suite, no Playwright dependency, and
 * scripts/ contains only the sanctioned placeholder script (no fake tests).
 *
 * Run: node --test tests/f07/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import {
  PLACEHOLDER_SCRIPT_REL,
  REPO_ROOT,
  WORKSPACE_PACKAGE_NAMES,
  readJson,
} from './helpers.mjs';

/** Recursive file list under a directory. */
function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

describe('F07 scope boundary (REQ-F07-7)', () => {
  it('scripts/ contains only the sanctioned placeholder script (no fake tests)', () => {
    const scriptsDir = join(REPO_ROOT, 'scripts');
    assert.equal(existsSync(scriptsDir), true, 'scripts/ must contain the F07 placeholder');
    const entries = readdirSync(scriptsDir, { withFileTypes: true });
    assert.equal(
      entries.length,
      1,
      `unexpected entries in scripts/: ${entries.map((e) => e.name).join(', ')}`,
    );
    assert.equal(entries[0].isFile(), true, 'scripts/ entries must be files');
    assert.equal(entries[0].name, 'test-e2e-placeholder.mjs');
    assert.equal(
      PLACEHOLDER_SCRIPT_REL,
      `scripts/${entries[0].name}`,
      'placeholder script path mismatch',
    );
  });

  it('no e2e/ directory or Playwright config exists yet', () => {
    for (const name of ['e2e', 'playwright.config.ts', 'playwright.config.js']) {
      assert.equal(existsSync(join(REPO_ROOT, name)), false, `${name} belongs to a later phase`);
    }
  });

  it('no workspace manifest adds a Playwright dependency', () => {
    const manifests = [join(REPO_ROOT, 'package.json')];
    for (const group of ['apps', 'packages']) {
      const groupDir = join(REPO_ROOT, group);
      if (!existsSync(groupDir)) continue;
      for (const entry of readdirSync(groupDir, { withFileTypes: true })) {
        if (entry.isDirectory()) {
          const manifest = join(groupDir, entry.name, 'package.json');
          if (existsSync(manifest)) manifests.push(manifest);
        }
      }
    }

    // Guard the guard: we really inspected the workspace manifests.
    assert.ok(manifests.length >= 1 + WORKSPACE_PACKAGE_NAMES.length);

    for (const manifestPath of manifests) {
      const manifest = readJson(manifestPath);
      for (const field of ['dependencies', 'devDependencies', 'optionalDependencies']) {
        const deps = manifest[field] ?? {};
        const playwrightDeps = Object.keys(deps).filter((name) => /playwright/i.test(name));
        assert.deepEqual(
          playwrightDeps,
          [],
          `${manifestPath} must not add Playwright dependencies`,
        );
      }
    }
  });

  it('scripts/ holds no test spec or fixture files masquerading as coverage', () => {
    const files = walk(join(REPO_ROOT, 'scripts')).map((file) => file.replace(`${REPO_ROOT}/`, ''));
    const fakeTests = files.filter((file) => /\.(?:test|spec)\.[cm]?[jt]sx?$/i.test(file));
    assert.deepEqual(
      fakeTests,
      [],
      `scripts/ must not contain test files: ${fakeTests.join(', ')}`,
    );
    assert.deepEqual(files, ['scripts/test-e2e-placeholder.mjs']);
  });
});
