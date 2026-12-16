/**
 * F07 — README script/package inventory contract.
 *
 * AC-F07-5 / REQ-F07-2 / REQ-F07-4 / REQ-F07-7: the documented root script
 * inventory equals the root package.json scripts keys in both directions, the
 * root scripts themselves are unchanged from plan.md §Root scripts, and every
 * package name referenced in README is a real workspace package.
 *
 * Run: node --test tests/f07/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import {
  EXPECTED_ROOT_SCRIPTS,
  README_PATH,
  REPO_ROOT,
  WORKSPACE_PACKAGE_NAMES,
  extractDocumentedRootScripts,
  readJson,
  readText,
} from './helpers.mjs';

const README = existsSync(README_PATH) ? readText(README_PATH) : '';
const ROOT_MANIFEST = readJson(join(REPO_ROOT, 'package.json'));

/** All package names declared by workspace manifests (apps/*, packages/*). */
function workspacePackageNames() {
  const names = new Set();
  for (const group of ['apps', 'packages']) {
    const groupDir = join(REPO_ROOT, group);
    if (!existsSync(groupDir)) continue;
    for (const entry of readdirSync(groupDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const manifest = join(groupDir, entry.name, 'package.json');
      if (existsSync(manifest)) {
        names.add(readJson(manifest).name);
      }
    }
  }
  return names;
}

describe('F07 README command inventory (AC-F07-5)', () => {
  it('README.md exists at the repo root', () => {
    assert.equal(existsSync(README_PATH), true, 'README.md is missing');
    assert.ok(README.trim().length > 0, 'README.md must not be empty');
  });

  it('root package.json scripts match plan.md §Root scripts exactly (no script drift)', () => {
    assert.deepEqual(ROOT_MANIFEST.scripts, EXPECTED_ROOT_SCRIPTS);
  });

  it('root test:e2e is exactly `node scripts/test-e2e-placeholder.mjs`', () => {
    assert.equal(ROOT_MANIFEST.scripts['test:e2e'], 'node scripts/test-e2e-placeholder.mjs');
  });

  it('README documents every root script (package.json -> README direction)', () => {
    const documented = new Set(extractDocumentedRootScripts(README));
    const missing = Object.keys(ROOT_MANIFEST.scripts).filter((name) => !documented.has(name));
    assert.deepEqual(missing, [], `root scripts missing from README: ${missing.join(', ')}`);
  });

  it('README documents no root script that does not exist (README -> package.json direction)', () => {
    const documented = extractDocumentedRootScripts(README);
    const scripts = ROOT_MANIFEST.scripts;
    const dangling = documented.filter((name) => !(name in scripts));
    assert.deepEqual(dangling, [], `README documents unknown pnpm scripts: ${dangling.join(', ')}`);
  });

  it('README documented script set equals the 11 contracted root scripts', () => {
    const documented = extractDocumentedRootScripts(README);
    assert.deepEqual(documented, Object.keys(EXPECTED_ROOT_SCRIPTS).sort());
  });

  it('every @coach/* package name in README is a real workspace package', () => {
    const real = workspacePackageNames();
    // Guard the guard: the workspace really has the contracted package set.
    for (const expected of WORKSPACE_PACKAGE_NAMES) {
      assert.equal(real.has(expected), true, `workspace package ${expected} missing from repo`);
    }

    const mentioned = new Set(README.match(/@coach\/[a-z0-9-]+/g) ?? []);
    assert.ok(mentioned.size > 0, 'README must reference @coach workspace packages');
    for (const name of mentioned) {
      assert.equal(real.has(name), true, `README references unknown package ${name}`);
    }
    for (const required of ['@coach/api', '@coach/web']) {
      assert.equal(mentioned.has(required), true, `README must reference ${required}`);
    }
  });

  it('every --filter package argument in README is a real workspace package', () => {
    const real = workspacePackageNames();
    const filtered = [...README.matchAll(/(?:--filter|-F)\s+(@coach\/[a-z0-9-]+)/g)].map(
      (match) => match[1],
    );
    assert.ok(filtered.length > 0, 'README must document at least one filtered pnpm command');
    for (const name of filtered) {
      assert.equal(real.has(name), true, `README filters on unknown package ${name}`);
    }
  });

  it('README documents the exact Worker dry-run command', () => {
    assert.match(
      README,
      /pnpm\s+--filter\s+@coach\/api\s+exec\s+wrangler\s+deploy\s+--dry-run/,
      'README must document `pnpm --filter @coach/api exec wrangler deploy --dry-run`',
    );
  });
});
