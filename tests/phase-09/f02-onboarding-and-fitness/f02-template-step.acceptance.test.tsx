/**
 * F02 — step 5 template pick / upload preview / validation errors
 * (AC-F02-5; REQ-F02-6; §4.1; DR-110 B).
 *
 * Uploads are real `File` objects into the real file input. Built-in selection
 * and valid uploads must preview name, weeks, runs per week, phases and week
 * pattern; an invalid, malformed, CSV-as-JSON or oversized file must show the
 * parse issues and write nothing.
 */
/** @vitest-environment jsdom */
import { cleanup, fireEvent, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  WIZARD_NOW,
  XSS_IMG,
  createMemoryAdapter,
  makeTemplateFile,
  makeTestServices,
  templateIssuesFor,
  templateWith,
  type MemoryAdapter,
} from './f02-fixtures';
import {
  advanceToStep,
  alertTexts,
  chooseBuiltinTemplate,
  fileInput,
  mainText,
  queryButton,
  renderAppAt,
  uploadFile,
  waitForStep,
} from './f02-dom';

interface RenderedStep5 {
  readonly adapter: MemoryAdapter;
  readonly container: HTMLElement;
}

async function goToTemplateStep(
  options: { fetchMock?: ReturnType<typeof vi.fn> } = {},
): Promise<RenderedStep5> {
  const adapter = createMemoryAdapter();
  const services = makeTestServices(adapter.adapter, WIZARD_NOW);
  const rendered = renderAppAt('/onboarding', services);
  await waitForStep(1);
  if (options.fetchMock !== undefined) vi.stubGlobal('fetch', options.fetchMock);
  await advanceToStep(5, services);
  await waitForStep(5);
  return { adapter, container: rendered.container };
}

function expectNoTemplateWrites(adapter: MemoryAdapter, writesBefore: number): void {
  expect(adapter.writes.length).toBe(writesBefore);
  expect(adapter.writes.every((write) => write.collection !== 'plans')).toBe(true);
  expect(adapter.rows('plans')).toHaveLength(0);
}

function expectTemplatePreview(text: string, name: string): void {
  expect(text).toContain(name);
  expect(text).toMatch(/\bweeks?\b/i);
  expect(text).toMatch(/runs?\s*(?:per|\/)\s*week/i);
  expect(text).toMatch(/\bphases?\b/i);
  expect(text).toMatch(/week\s*pattern/i);
  expect(text).toMatch(/\bbase\b/i);
  expect(text).toMatch(/\bbuild\b/i);
  expect(text).toMatch(/\bpeak\b/i);
  expect(text).toMatch(/\btaper\b/i);
  for (const marker of ['20', '30', '40']) {
    expect(text).toContain(marker);
  }
  for (const day of ['sat', 'sun', 'mon', 'wed', 'thu']) {
    expect(text).toMatch(new RegExp(day, 'i'));
  }
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AC-F02-5 — built-in template preview', () => {
  it('selecting the built-in template previews name, weeks, runs/week, phases and week pattern without writing or calling the network', async () => {
    const fetchMock = vi.fn();
    const { adapter } = await goToTemplateStep({ fetchMock });
    const writesBefore = adapter.writes.length;

    await chooseBuiltinTemplate();

    const text = mainText();
    expectTemplatePreview(text, 'Marathon, 2 runs per week');
    expectNoTemplateWrites(adapter, writesBefore);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('AC-F02-5 — uploaded template preview and validation issues', () => {
  it('previews a valid uploaded JSON template by its own name and data', async () => {
    const fetchMock = vi.fn();
    const { adapter } = await goToTemplateStep({ fetchMock });
    const writesBefore = adapter.writes.length;
    const text = templateWith((doc) => {
      doc.name = 'QA Upload Template';
      (doc.weeks as Record<string, unknown>).min = 18;
      (doc.weeks as Record<string, unknown>).ideal = 26;
      (doc.weeks as Record<string, unknown>).max = 36;
    });

    uploadFile(makeTemplateFile(text, 'qa-upload.json'));

    await waitFor(() => {
      if (!mainText().includes('QA Upload Template')) throw new Error('uploaded preview missing');
    });
    const preview = mainText();
    expect(preview).toMatch(/\bweeks?\b/i);
    expect(preview).toMatch(/runs?\s*(?:per|\/)\s*week/i);
    expect(preview).toMatch(/\bphases?\b/i);
    expect(preview).toMatch(/week\s*pattern/i);
    expect(preview).toContain('18');
    expect(preview).toContain('26');
    expect(preview).toContain('36');
    expect(preview).toMatch(/\bbase\b/i);
    expect(preview).toMatch(/\btaper\b/i);
    for (const day of ['sat', 'sun', 'mon', 'wed', 'thu']) {
      expect(preview).toMatch(new RegExp(day, 'i'));
    }
    expectNoTemplateWrites(adapter, writesBefore);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows every path and message of an invalid zod template, keeps Next on step 5 and writes nothing', async () => {
    const { adapter } = await goToTemplateStep();
    const writesBefore = adapter.writes.length;
    const text = templateWith((doc) => {
      const sessions = doc.sessions as Array<Record<string, unknown>>;
      const tests = doc.tests as Array<Record<string, unknown>>;
      sessions[0].phase = 'nowhere';
      tests[0].week = 'ab12';
    });
    const expected = templateIssuesFor(text);
    expect(expected.length).toBeGreaterThanOrEqual(2);

    uploadFile(makeTemplateFile(text, 'invalid-zod.json'));

    await waitFor(() => {
      const body = mainText();
      const first = expected[0];
      if (first === undefined) return;
      if (!body.includes(first.path) && !body.includes(first.message)) {
        throw new Error('expected validation issues to appear');
      }
    });

    const body = mainText();
    for (const issue of expected) {
      expect(body).toContain(issue.path);
      expect(body).toContain(issue.message);
    }
    expectNoTemplateWrites(adapter, writesBefore);

    const next = queryButton(/next/i);
    if (next !== null && !next.disabled) fireEvent.click(next);
    expect(fileInput()).toBeTruthy();
    expect(adapter.rows('plans')).toHaveLength(0);
  });

  it('rejects malformed JSON, CSV-as-JSON and a file over 1 MB with a visible error and no writes', async () => {
    const cases: Array<{ label: string; file: File }> = [
      { label: 'malformed JSON', file: makeTemplateFile('{not-json', 'malformed.json') },
      {
        label: 'CSV-as-JSON',
        file: makeTemplateFile(
          'week,day,kind,distance_km,segments\n1,mon,easy,5,\n',
          'template.csv',
          'text/csv',
        ),
      },
      {
        label: 'oversized JSON',
        file: makeTemplateFile('x'.repeat(1_048_577), 'too-big.json'),
      },
    ];

    for (const testCase of cases) {
      cleanup();
      const { adapter } = await goToTemplateStep();
      const writesBefore = adapter.writes.length;
      const beforeText = mainText();

      uploadFile(testCase.file);

      await waitFor(() => {
        const current = mainText();
        const visibleAlerts = alertTexts();
        const changed = current !== beforeText;
        const mentionsIssue =
          /invalid|validation|issue|error|could not|too (?:big|large)|size|1\s*MB|parse/i.test(
            current,
          );
        if (visibleAlerts.length === 0 && !(changed && mentionsIssue)) {
          throw new Error(`expected an upload error for ${testCase.label}`);
        }
      });
      expect(alertTexts().length > 0 || mainText() !== beforeText).toBe(true);
      expectNoTemplateWrites(adapter, writesBefore);

      const next = queryButton(/next/i);
      if (next !== null && !next.disabled) fireEvent.click(next);
      expect(adapter.rows('plans')).toHaveLength(0);
      expect(fileInput()).toBeTruthy();
    }
  });

  it('renders a hostile template name as text with no script, image or onerror handler and never calls the network', async () => {
    const fetchMock = vi.fn();
    const alertMock = vi.spyOn(window, 'alert').mockImplementation(() => undefined);
    const { adapter, container } = await goToTemplateStep({ fetchMock });
    const writesBefore = adapter.writes.length;
    const text = templateWith((doc) => {
      doc.name = XSS_IMG;
    });

    uploadFile(makeTemplateFile(text, 'hostile-name.json'));

    await waitFor(() => {
      if (!mainText().includes(XSS_IMG))
        throw new Error('hostile template name not previewed as text');
    });

    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('[onerror]')).toBeNull();
    expect(mainText()).toContain(XSS_IMG);
    expect(alertMock).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expectNoTemplateWrites(adapter, writesBefore);
  });
});
