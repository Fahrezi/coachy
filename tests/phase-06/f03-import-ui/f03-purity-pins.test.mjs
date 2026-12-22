/**
 * F03 — purity and wiring pins for the import UI (REQ-F03-1..6, REQ-F03-9;
 * AC-F03-10).
 *
 * The runtime suites prove what the panel *does*; these pins prove what the modules
 * are allowed to *contain*, because two of the card's rules are invisible at runtime:
 * the worker adapter stays a thin adapter (DR-74 §B), and the components never build
 * their own worker, adapter or clock (REQ-F03-3) — the injected `ImportServices` is
 * the only seam.
 *
 * Comments are stripped first, so a doc comment may name a forbidden API.
 *
 * Run: node --test --test-concurrency=1 tests/phase-06/f03-import-ui/*.test.mjs
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');
const webSrc = path.join(repoRoot, 'apps', 'web', 'src');

const F03_MODULES = [
  'import/parse.worker.ts',
  'import/workerClient.ts',
  'import/services.tsx',
  'import/ImportPanel.tsx',
  'import/PreviewForm.tsx',
];

/** Clock and randomness reads that must be injected instead. */
const CLOCK_TOKENS = ['Date.now(', 'new Date()', 'performance.now(', 'Math.random('];

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
}

function strippedSource(relativePath) {
  return stripComments(readFileSync(path.join(webSrc, relativePath), 'utf8'));
}

describe('REQ-F03-1 / DR-74 §B — parse.worker.ts is a thin adapter', () => {
  it('only receives a message, calls parseActivityFile and replies', () => {
    const worker = strippedSource('import/parse.worker.ts');

    assert.match(
      worker,
      /parseActivityFile\s*\(/,
      'the adapter must delegate to parseActivityFile',
    );

    // No parsing logic of its own: the format readers stay in `import/parse/**`.
    for (const token of [
      'parseFitActivity',
      'parseGpxActivity',
      'parseTcxActivity',
      'detectFormat',
      'readXmlDocument',
      'fit-file-parser',
      'fast-xml-parser',
      '@coach/',
    ]) {
      assert.equal(
        worker.includes(token),
        false,
        `parse.worker.ts must not contain "${token}": the adapter holds no parsing logic`,
      );
    }

    // No worker construction, no DOM, no logging, no clock and no randomness.
    for (const token of ['new Worker(', 'window.', 'document.', 'console.', ...CLOCK_TOKENS]) {
      assert.equal(worker.includes(token), false, `parse.worker.ts must not contain "${token}"`);
    }

    // No cycle back into the UI layer.
    assert.equal(
      /from\s+['"]\.\/(?:workerClient|services|ImportPanel|PreviewForm|PlanPage)['"]/.test(worker),
      false,
      'parse.worker.ts must not import the UI modules',
    );

    // Bite control: the adapter really is the file that replies.
    assert.match(worker, /postMessage/);
  });
});

describe('REQ-F03-2 — the client never parses on the main thread', () => {
  it('contains no parse entry point and no clock or randomness', () => {
    const client = strippedSource('import/workerClient.ts');

    for (const token of [
      'parseActivityFile',
      'parseFitActivity',
      'parseGpxActivity',
      'parseTcxActivity',
      'detectFormat',
      ...CLOCK_TOKENS,
    ]) {
      assert.equal(
        client.includes(token),
        false,
        `workerClient.ts must not contain "${token}": parsing happens in the worker`,
      );
    }

    assert.match(client, /new\s+Worker\s*\(/, 'workerClient.ts is the one worker call site');
    assert.match(client, /terminate\s*\(/, 'the one-shot client must terminate the worker');
  });
});

describe('REQ-F03-3 — components construct no worker, adapter or clock', () => {
  it('keeps ImportPanel and PreviewForm free of infrastructure construction', () => {
    for (const module of ['import/ImportPanel.tsx', 'import/PreviewForm.tsx']) {
      const source = strippedSource(module);

      for (const token of [
        'new Worker(',
        'createLocalAdapter',
        'createBrowserActivityStore',
        'new Dexie',
        'dexie',
        '@coach/storage',
        ...CLOCK_TOKENS,
      ]) {
        assert.equal(
          source.includes(token),
          false,
          `apps/web/src/${module} must not contain "${token}": the services are injected`,
        );
      }

      assert.match(source, /useImportServices/, `${module} must read the injected services`);
    }
  });
});

describe('REQ-F03-6/7 — the save wiring the card names is present', () => {
  it('builds the record from the injected clock, the derived local date and the real digest', () => {
    const panel = strippedSource('import/ImportPanel.tsx');

    for (const symbol of [
      'createActivityId',
      'deriveLocalDate',
      'buildActivityRecord',
      'findDuplicate',
      'sha256Hex',
    ]) {
      assert.match(panel, new RegExp(`\\b${symbol}\\b`), `ImportPanel must use ${symbol}`);
    }

    // The duplicate rule is re-checked against the stored list on every save attempt.
    assert.match(panel, /listActivities/, 'the save path must read the stored activities');
  });

  it('validates the preview values with the shared draft schema', () => {
    const form = strippedSource('import/PreviewForm.tsx');
    assert.match(
      form,
      /activityDraftSchema|parseActivityDraft/,
      'PreviewForm must validate with the shared draft schema (REQ-F03-5)',
    );
  });
});

describe('AGENTS.md — no node builtins, no process access and no `any`', () => {
  it('keeps every F03 module portable to the browser and worker targets', () => {
    const anyPattern = /(?::\s*any\b|\bas\s+any\b|<any>|\bany\[\])/;

    for (const module of F03_MODULES) {
      const source = strippedSource(module);

      for (const token of ["from 'node:", 'from "node:', 'require(', 'process.']) {
        assert.equal(
          source.includes(token),
          false,
          `apps/web/src/${module} must not contain "${token}" (browser/worker build)`,
        );
      }

      assert.equal(anyPattern.test(source), false, `apps/web/src/${module} must not use any`);
    }
  });
});
