/**
 * Phase 10 F02 — layout and accessibility source pins (AC-F02-8; REQ-F02-6;
 * Review §4 / Phase 09 UI standard).
 *
 * Static, read-only checks over the new calendar modules:
 *   - no fixed width above 320 px, no `w-screen`, no inline pixel width, so the
 *     control wraps at 375 px;
 *   - the button is a real `<button type="button">` with `min-h-11` (44 px),
 *     `w-full sm:w-auto`, `dark:` variants, `aria-describedby` hint linkage and
 *     `disabled` in the busy/no-plan/error states;
 *   - every status has translated text (never colour alone) and the saved status
 *     lives in `role="status"`; no theme toggle is introduced.
 *
 * Comments are stripped before scanning so prose may name a forbidden API.
 * Run: node --test --test-concurrency=1 tests/phase-10/f02-ics-download-ui/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');
const webSrc = path.join(repoRoot, 'apps', 'web', 'src');
const calendarSrc = path.join(webSrc, 'calendar');

const CALENDAR_FILES = ['downloadIcs.ts', 'IcsDownloadButton.tsx', 'planIcsExport.ts'];

const PX_WIDTH_PATTERNS = [
  /\b(?:min-|max-)?w-\[(\d+)px\]/g,
  /(?:min|max)?[Ww]idth:\s*['"]?(\d+)px/g,
];

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
}

function readSource(relativePath) {
  return stripComments(readFileSync(path.join(webSrc, relativePath), 'utf8'));
}

const calendarModules = CALENDAR_FILES.filter((file) => existsSync(path.join(calendarSrc, file)));
const sources = new Map(calendarModules.map((file) => [file, readSource(`calendar/${file}`)]));
const buttonSource = sources.get('IcsDownloadButton.tsx') ?? '';
const allCalendar = [...sources.values()].join('\n');

function pixelWidthOffenders(file, source) {
  const offenders = [];

  for (const pattern of PX_WIDTH_PATTERNS) {
    for (const match of source.matchAll(pattern)) {
      const pixels = Number(match[1]);

      if (Number.isFinite(pixels) && pixels > 320) {
        offenders.push(`${file}: ${match[0]}`);
      }
    }
  }

  return offenders;
}

describe('AC-F02-8 — 375 px layout hygiene in every new calendar module', () => {
  it('ships exactly the three calendar production modules and scans none empty', () => {
    assert.equal(existsSync(calendarSrc), true);
    const production = readdirSync(calendarSrc, { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name)
      .filter((name) => !/\.test\.tsx?$/.test(name))
      .sort();

    assert.deepEqual(production, [...CALENDAR_FILES].sort());

    for (const file of CALENDAR_FILES) {
      assert.ok(
        (sources.get(file) ?? '').length > 100,
        `calendar/${file} is missing or suspiciously empty`,
      );
    }
  });

  it('uses no fixed width above 320 px, no w-screen, no inline width and no theme toggle', () => {
    for (const file of CALENDAR_FILES) {
      const source = sources.get(file) ?? '';

      assert.deepEqual(pixelWidthOffenders(file, source), [], `${file} fixed width > 320 px`);
      assert.equal(/\bw-screen\b|\bmin-w-screen\b/.test(source), false, `${file} w-screen`);
      assert.equal(/style=\{\{[^}]*width/.test(source), false, `${file} inline pixel width`);
      assert.equal(
        /matchMedia|prefers-color-scheme|data-theme|next-themes|colorScheme/.test(source),
        false,
        `${file} theme toggle/preference`,
      );
      assert.equal(/<h1\b/.test(source), false, `${file} adds no second h1`);
    }
  });
});

describe('AC-F02-8 — 44 px button, dark variants, keyboard and status semantics', () => {
  it('renders a real native button with min-h-11, w-full sm:w-auto and dark: classes', () => {
    assert.ok(buttonSource.length > 0, 'calendar/IcsDownloadButton.tsx is missing');

    assert.match(buttonSource, /<button\b/, 'the control must be a native button');
    assert.match(buttonSource, /type=["']button["']/);
    assert.match(buttonSource, /min-h-11/);
    assert.match(buttonSource, /w-full/);
    assert.match(buttonSource, /sm:w-auto/);
    assert.match(buttonSource, /dark:/);
    assert.equal(/<a\b/.test(buttonSource), false, 'the calendar control is never a link');
    assert.equal(
      /tabIndex\s*=\s*\{\s*-1\s*\}|tabindex=["']-1["']/i.test(buttonSource),
      false,
      'nothing removes keyboard focus from the button',
    );
    assert.match(buttonSource, /disabled=\{/, 'the button must disable while busy/no-plan/error');
  });

  it('links the hint through aria-describedby, reports saved in role=status and shows every state as text', () => {
    assert.match(buttonSource, /aria-describedby=\{/);
    assert.match(buttonSource, /id=\{/, 'the hint needs an id for aria-describedby');
    assert.match(buttonSource, /role=["']status["']/);
    assert.match(buttonSource, /UI_TRANSLATION_EN\.calendar|calendar\.heading/);

    for (const key of ['button', 'hint', 'preparing', 'saved', 'noPlan', 'error', 'retry']) {
      assert.match(
        buttonSource,
        new RegExp(`\\b${key}\\b`),
        `the button must use the calendar.${key} translation key`,
      );
    }

    for (const file of [
      'routes/PlanPage.tsx',
      'routes/SettingsPage.tsx',
      'calendar/IcsDownloadButton.tsx',
    ]) {
      assert.match(readSource(file), /dark:/, `${file} must carry dark: variants`);
    }
  });

  it('keeps the Settings heading hierarchy: one page h1 and the Calendar section h2', () => {
    const settings = readSource('routes/SettingsPage.tsx');
    const plan = readSource('routes/PlanPage.tsx');

    assert.equal((plan.match(/<h1\b/g) ?? []).length, 1);
    assert.equal((settings.match(/<h1\b/g) ?? []).length, 1);
    assert.match(
      settings,
      /<h2[^>]*>\s*\{[^}]*calendar\.heading[^}]*\}\s*<\/h2>/,
      'the Calendar section uses an h2, never an h3 or a new h1',
    );
    assert.equal(
      /<h1[^>]*>\s*\{[^}]*calendar\.heading/.test(settings),
      false,
      'the Calendar section is not a page heading',
    );
    assert.equal(/<h1\b/.test(allCalendar), false, 'the calendar modules add no page heading');
  });
});
