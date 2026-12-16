/**
 * F03 — 375 px structural checks (AC-F03-7, REQ-F03-8).
 *
 * jsdom does not apply CSS, so these are structural proofs plus the recorded
 * manual browser check (owner action OA-02, DR-07):
 *  - no fixed width utility/declaration above 320 px in apps/web source,
 *  - nav tap targets reach 44 px via explicit min-h/h or equivalent padding,
 *  - the shell keeps a fluid layout (no viewport-fixed widths, no inline style
 *    widths) and the mobile viewport meta stays in place.
 *
 * Run: node --test --test-concurrency=1 tests/f03/*.test.mjs
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { before, describe, it } from 'node:test';
import {
  ROUTES,
  NOT_FOUND,
  readText,
  relativeToRepo,
  runDomProbe,
  sourceFiles,
  tapTargetHeightPx,
  webDir,
} from './helpers.mjs';

const MAX_FIXED_WIDTH_PX = 320;
const MIN_TAP_TARGET_PX = 44;

/** Remove @media/@supports preludes so breakpoint widths are not counted. */
function stripAtRulePreludes(css) {
  return css.replace(/@(?:media|supports|container)[^{]*\{/g, '{');
}

function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
}

function scanFixedWidths(text) {
  const findings = [];
  const patterns = [
    { label: 'Tailwind w-[Npx]', regex: /(^|[\s"'`])w-\[(\d+(?:\.\d+)?)px\]/g },
    { label: 'Tailwind min-w-[Npx]', regex: /(^|[\s"'`])min-w-\[(\d+(?:\.\d+)?)px\]/g },
    { label: 'Tailwind basis-[Npx]', regex: /(^|[\s"'`])basis-\[(\d+(?:\.\d+)?)px\]/g },
    { label: 'CSS width: Npx', regex: /(?:^|[;{\s])(?:min-)?width\s*:\s*(\d+(?:\.\d+)?)px/g },
    { label: 'inline style width', regex: /width\s*:\s*['"](\d+(?:\.\d+)?)px['"]/g },
  ];
  for (const { label, regex } of patterns) {
    for (const match of text.matchAll(regex)) {
      const value = Number(match[2] ?? match[1]);
      if (value > MAX_FIXED_WIDTH_PX) {
        findings.push({ label, value });
      }
    }
  }
  return findings;
}

let probe;

describe('F03 375 px structural rules (AC-F03-7, REQ-F03-8)', () => {
  before(() => {
    probe = runDomProbe();
  });

  it('source contains no fixed width above 320 px', () => {
    const files = sourceFiles();
    assert.ok(files.length > 0, 'expected apps/web/src source files');
    const findings = [];
    for (const file of files) {
      const isCss = file.endsWith('.css');
      let text = stripComments(readText(file));
      if (isCss) text = stripAtRulePreludes(text);
      for (const finding of scanFixedWidths(text)) {
        findings.push(`${relativeToRepo(file)}: ${finding.label} = ${finding.value}px`);
      }
    }
    assert.deepEqual(findings, [], `fixed widths above ${MAX_FIXED_WIDTH_PX}px found`);
  });

  it('index.html keeps the responsive viewport meta required for 375 px layout', () => {
    const html = readText(path.join(webDir, 'index.html'));
    const meta = html.match(/<meta[^>]*name=["']viewport["'][^>]*>/i);
    assert.ok(meta, 'viewport meta is required');
    assert.match(meta[0], /width=device-width/i);
    assert.equal(
      /(?:maximum-scale|user-scalable\s*=\s*no)/i.test(meta[0]),
      false,
      'viewport must not disable zoom',
    );
  });

  it('every nav link reaches a 44 px tap target through classes', () => {
    for (const routePath of [...ROUTES.map((route) => route.path), NOT_FOUND.path]) {
      const facts = probe.report.scenarios[`route:${routePath}`];
      assert.ok(facts, `missing probe scenario route:${routePath}`);
      for (const link of facts.navLinks) {
        const height = tapTargetHeightPx(link.className);
        assert.ok(
          height >= MIN_TAP_TARGET_PX,
          `${routePath} nav link "${link.text}" must have a >= ${MIN_TAP_TARGET_PX}px tap target, ` +
            `classes "${link.className}" estimate ${height}px`,
        );
      }
    }
  });

  it('AppShell renders no fixed pixel widths in its markup (fluid layout only)', () => {
    for (const [name, facts] of Object.entries(probe.report.scenarios)) {
      for (const link of facts.navLinks) {
        const findings = scanFixedWidths(link.className);
        assert.deepEqual(findings, [], `${name} nav link uses a fixed width: ${link.className}`);
      }
    }
  });

  it('sheets and layout classes stay fluid: no viewport-width-locked shell wrapper', () => {
    const shellSource = readText(path.join(webDir, 'src/components/AppShell.tsx'));
    assert.equal(
      /\b(?:w-screen|min-w-screen|max-w-none)\b/.test(shellSource),
      false,
      'AppShell must not lock its width to the viewport',
    );
    assert.equal(
      /\boverflow-x-hidden\b|\boverflow-x-clip\b/.test(shellSource),
      false,
      'hiding horizontal overflow would mask a 375 px layout defect',
    );
  });

  it('manual 375 px browser check is recorded as owner action OA-02', () => {
    const ownerActions = readText(path.join(webDir, '..', '..', 'docs/reports/owner-actions.md'));
    assert.match(ownerActions, /375/, 'owner-actions.md must record the manual 375 px check');
  });
});
