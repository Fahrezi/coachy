/**
 * F01 — route, nav and dependency pins (DR-83, DR-84, DR-88).
 *
 * The card stands up a data seam and a Home card; it must not move a single route
 * or nav entry, and it must not add a dependency:
 * - the route tree stays `['/', '/plan', '/reviews', '/settings', '*']` and the nav
 *   stays the four Phase 01 entries — the run and strength flows select their
 *   content with `?review=` / `?strength=` **in-page** (DR-84), so no path
 *   parameter and no nested route file appears;
 * - `apps/web/src/routes/` still holds exactly the five page modules (the card may
 *   edit `HomePage.tsx`, not add a page);
 * - `apps/web/src/reviews/` holds exactly the six F01 modules at the top level
 *   (later cards own subdirectories);
 * - `apps/web/package.json` declares no new package: no chart library, no
 *   `@testing-library/user-event`, no i18n library (DR-83), and no workspace
 *   manifest anywhere pulls Playwright in (real-browser e2e is Phase 9, DR-85).
 *
 * Run: node --test --test-concurrency=1 tests/phase-07/f01-review-data-seam/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');
const webSrc = path.join(repoRoot, 'apps', 'web', 'src');

function readText(absolutePath) {
  return readFileSync(absolutePath, 'utf8');
}

function readJson(absolutePath) {
  return JSON.parse(readText(absolutePath));
}

/** Remove `//` and block comments so a pin can never match documentation. */
function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
}

/** The route paths declared in `AppRoutes`, in order. */
function routePaths() {
  const app = stripComments(readText(path.join(webSrc, 'App.tsx')));

  return [...app.matchAll(/\bpath="([^"]*)"/g)].map((match) => match[1]);
}

/** The nav entries as `[to, label]` pairs, in order. */
function navEntries() {
  const shell = stripComments(readText(path.join(webSrc, 'components', 'AppShell.tsx')));

  return [...shell.matchAll(/to:\s*'([^']+)',\s*label:\s*'([^']+)'/g)].map((match) => [
    match[1],
    match[2],
  ]);
}

/** Production `.ts`/`.tsx` module names in a directory (no recursion, no tests). */
function moduleNames(directory) {
  return readdirSync(directory)
    .filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name))
    .sort();
}

describe('DR-84 — the route tree and the nav stay byte-identical', () => {
  it('declares exactly the five Phase 01 routes, in order', () => {
    assert.deepEqual(routePaths(), ['/', '/plan', '/reviews', '/settings', '*']);
  });

  it('declares exactly the four nav entries, in order, with their labels', () => {
    assert.deepEqual(navEntries(), [
      ['/', 'Home'],
      ['/plan', 'Plan'],
      ['/reviews', 'Reviews'],
      ['/settings', 'Settings'],
    ]);
  });

  it('selects the review flow in-page: no path parameter, no nested route', () => {
    const app = stripComments(readText(path.join(webSrc, 'App.tsx')));
    const reviewsPage = stripComments(readText(path.join(webSrc, 'routes', 'ReviewsPage.tsx')));

    assert.doesNotMatch(app, /path="[^"]*:/, 'the route tree must carry no path parameter');
    assert.doesNotMatch(
      app,
      /plannedSessionId|\?review=|\?strength=/,
      'App.tsx must not select a review',
    );
    assert.doesNotMatch(reviewsPage, /<Route\b|<Routes\b/, 'ReviewsPage must not nest routes');

    // The selection lives in the `/reviews` page body, keyed by the documented query
    // string (DR-84); the contract is pinned here so a later card cannot turn it into
    // a route of its own.
    assert.match(
      stripComments(readText(path.join(webSrc, 'routes', 'HomePage.tsx'))),
      /HomeReviewCards/,
      'the Home page hosts the pending card (DR-84)',
    );
  });

  it('adds no page module and no extra top-level review module', () => {
    assert.deepEqual(moduleNames(path.join(webSrc, 'routes')), [
      'HomePage.tsx',
      'NotFoundPage.tsx',
      'PlanPage.tsx',
      'ReviewsPage.tsx',
      'SettingsPage.tsx',
    ]);

    const reviewRoot = path.join(webSrc, 'reviews');
    assert.equal(existsSync(reviewRoot), true, 'apps/web/src/reviews must exist');
    assert.deepEqual(moduleNames(reviewRoot), [
      'HomeReviewCards.tsx',
      'draft.ts',
      'pending.ts',
      'services.tsx',
      'store.ts',
      'translation.ts',
    ]);
  });
});

describe('DR-83 — no new dependency', () => {
  it('declares exactly the packages `apps/web` already had', () => {
    const manifest = readJson(path.join(repoRoot, 'apps', 'web', 'package.json'));

    assert.deepEqual(Object.keys(manifest.dependencies).sort(), [
      '@coach/shared',
      '@coach/storage',
      'fast-xml-parser',
      'fit-file-parser',
      'react',
      'react-dom',
      'react-router-dom',
      'zod',
    ]);
    assert.deepEqual(Object.keys(manifest.devDependencies).sort(), [
      '@tailwindcss/vite',
      '@testing-library/react',
      '@types/react',
      '@types/react-dom',
      '@vitejs/plugin-react',
      'jsdom',
      'tailwindcss',
      'vite',
      'vite-plugin-pwa',
      'vitest',
      'wrangler',
    ]);
  });

  it('pulls in no chart, i18n, browser-e2e or user-event package anywhere', () => {
    const forbidden = [
      'playwright',
      '@playwright/test',
      '@testing-library/user-event',
      'recharts',
      'chart.js',
      'd3',
      'i18next',
      'react-i18next',
      'date-fns',
      'luxon',
      'moment',
    ];

    const manifests = [
      path.join(repoRoot, 'package.json'),
      path.join(repoRoot, 'apps', 'web', 'package.json'),
      path.join(repoRoot, 'apps', 'api', 'package.json'),
      ...readdirSync(path.join(repoRoot, 'packages'), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => path.join(repoRoot, 'packages', entry.name, 'package.json')),
    ].filter((manifest) => existsSync(manifest));

    for (const manifest of manifests) {
      const parsed = readJson(manifest);
      const names = [
        ...Object.keys(parsed.dependencies ?? {}),
        ...Object.keys(parsed.devDependencies ?? {}),
        ...Object.keys(parsed.optionalDependencies ?? {}),
      ];

      for (const name of forbidden) {
        assert.equal(
          names.includes(name),
          false,
          `${path.relative(repoRoot, manifest)} must not declare ${name} (DR-83/DR-85)`,
        );
      }
    }
  });

  it('keeps the review modules free of new runtime specifiers', () => {
    const allowedSpecifiers = new Set([
      '@coach/shared',
      '@coach/storage',
      'react',
      'react-router-dom',
      'zod',
    ]);

    const reviewDir = path.join(webSrc, 'reviews');
    const modules = moduleNames(reviewDir).map((name) => path.join(reviewDir, name));

    for (const module of modules) {
      const source = stripComments(readText(module));
      const specifiers = [
        ...source.matchAll(/^\s*import\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
        ...source.matchAll(/^\s*export\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
      ].map((match) => match[1]);

      for (const specifier of specifiers) {
        if (specifier.startsWith('.') || specifier.startsWith('node:')) {
          // Relative imports are the app's own modules; `node:` stays forbidden.
          assert.equal(
            specifier.startsWith('node:'),
            false,
            `${path.relative(webSrc, module)} must not import ${specifier}`,
          );
          continue;
        }

        assert.equal(
          allowedSpecifiers.has(specifier),
          true,
          `${path.relative(webSrc, module)} must not import ${specifier} (DR-83: no new dependency)`,
        );
      }
    }
  });
});
