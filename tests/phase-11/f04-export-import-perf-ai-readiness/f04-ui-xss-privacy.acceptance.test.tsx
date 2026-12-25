/**
 * Phase 11 F04 — hostile note rendering as inert text and no AI surface / settings control
 * (AC-F04-1 security/XSS; AC-F04-3 item 1 + checklist "ai_coach false, no gateway, no AI
 * settings"). jsdom over the real routes with the demo data seeded into the in-memory adapter
 * double (the same records that round-trip deep-equal in the node export suite).
 */
/** @vitest-environment jsdom */
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FLAGS } from '../../../apps/web/src/config/flags';
import { UI_TRANSLATION_EN } from '../../../apps/web/src/ui/translation';

import {
  accessibleLabel,
  mainEl,
  mainText,
  renderAppAt,
  stubFetch,
  waitForCondition,
  type FetchDouble,
} from '../../phase-09/f04-plan-activity-trends-7e/f04-dom';
import {
  ACTION_NOW,
  DEMO_NOW,
  HOSTILE_NOTE,
  TIME_ZONE,
  XSS_IMG,
  XSS_PAYLOAD,
  createMemoryAdapter,
  demoCollectionRecords,
  demoData12,
  makeDemoDraft,
} from './f04-fixtures';

const TEXT = UI_TRANSLATION_EN;

let fetchDouble: FetchDouble | null = null;

beforeEach(() => {
  fetchDouble = stubFetch();
});

afterEach(() => {
  cleanup();
  fetchDouble?.restore();
  fetchDouble = null;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AC-F04-1 — a hostile note survives as text on the Activity detail', () => {
  it('renders the script/img note verbatim as text with no HTML sink', async () => {
    const data = demoData12();
    const hostile = {
      ...data,
      activities: data.activities.map((activity, index) =>
        index === 0 ? { ...activity, note: HOSTILE_NOTE } : activity,
      ),
    };
    const adapter = createMemoryAdapter(demoCollectionRecords(hostile, makeDemoDraft(hostile)));
    const services = { adapter, now: () => DEMO_NOW, timeZone: TIME_ZONE };
    const activity = hostile.activities[0];

    renderAppAt(`/activity/${activity?.id ?? ''}`, services);
    await waitForCondition(
      () => mainText().includes(TEXT.activity.noteHeading) && mainText().includes(XSS_IMG),
      'the activity note did not render',
    );

    expect(mainText()).toContain(HOSTILE_NOTE);
    expect(mainText()).toContain(XSS_IMG);
    expect(mainText()).toContain(XSS_PAYLOAD);
    expect(mainText()).not.toContain(TEXT.activity.noteEmpty);
    expect(mainEl().querySelector('img')).toBeNull();
    expect(mainEl().querySelector('script')).toBeNull();
    expect(mainEl().querySelector('[onerror]')).toBeNull();
    expect(mainEl().innerHTML).not.toMatch(/<img\b|<script\b/i);
    expect(fetchDouble?.nonHealthUrls()).toStrictEqual([]);
  });
});

describe('AC-F04-3 — FLAGS.ai_coach false, no AI surface or AI settings control', () => {
  it('shows the static "not part of this build" line on Settings with no AI control, link or gateway', async () => {
    expect(Object.keys(FLAGS)).toStrictEqual(['ai_coach']);
    expect(FLAGS.ai_coach).toBe(false);
    expect(Object.isFrozen(FLAGS)).toBe(true);

    const data = demoData12();
    const adapter = createMemoryAdapter(demoCollectionRecords(data, makeDemoDraft(data)));
    const services = { adapter, now: () => DEMO_NOW, timeZone: TIME_ZONE };

    renderAppAt('/settings', services);
    await waitForCondition(
      () =>
        mainText().includes(TEXT.settings.aiHeading) &&
        mainText().includes(TEXT.settings.aiNotInBuild) &&
        mainText().includes(TEXT.settings.demoDataHeading),
      'the Settings screen did not load',
    );

    expect(mainText()).toContain(TEXT.settings.aiNotInBuild);
    expect(mainText()).not.toMatch(/\bgateway\b|openai|anthropic|gemini|api[ _-]?key|\bask ai\b/i);
    expect(mainEl().querySelectorAll('[data-ai], [data-coach]')).toHaveLength(0);

    const hrefs = Array.from(mainEl().querySelectorAll('a')).map(
      (anchor) => anchor.getAttribute('href') ?? '',
    );
    expect(hrefs).not.toContain('/coach');
    expect(hrefs).not.toContain('/ai');

    const controlLabels = Array.from(
      mainEl().querySelectorAll<HTMLElement>('input, select, textarea'),
    ).map((control) => accessibleLabel(control));
    for (const label of controlLabels) {
      expect(label, `control "${label}"`).not.toMatch(
        /provider|model|api[ _-]?key|gateway|ai coach/i,
      );
    }

    // Settings is read-only here: the demo settings record still has the disabled placeholder only.
    const settingsRows = (await adapter.list('settings')) as unknown as {
      ai?: Record<string, unknown>;
    }[];
    expect(settingsRows[0]?.ai).toStrictEqual({ enabled: false, monthlyCallBudget: 20 });
    expect(fetchDouble?.nonHealthUrls()).toStrictEqual([]);
  });

  it('renders the Advice tab on the demo data with engine-source rows only and no AI surface', async () => {
    const data = demoData12();
    const adapter = createMemoryAdapter(demoCollectionRecords(data, makeDemoDraft(data)));
    const services = { adapter, now: () => ACTION_NOW, timeZone: TIME_ZONE };

    renderAppAt('/advice', services);
    await waitForCondition(
      () =>
        mainText().includes(TEXT.advice.listHeading) &&
        mainText().includes(TEXT.advice.adjustmentsHeading) &&
        !mainText().includes(TEXT.states.loading),
      'the Advice tab did not load',
    );

    const adviceRows = (await adapter.list('advice')) as unknown as {
      source?: string;
      message?: string;
    }[];
    const adjustmentRows = (await adapter.list('adjustments')) as unknown as {
      source?: string;
    }[];
    expect(adviceRows.length).toBeGreaterThan(0);
    expect(adviceRows.every((row) => row.source === 'engine')).toBe(true);
    expect(adjustmentRows.every((row) => row.source === 'engine')).toBe(true);
    expect(adviceRows.some((row) => mainText().includes(row.message ?? 'x'))).toBe(true);

    expect(mainText()).not.toMatch(/\bgateway\b|openai|anthropic|gemini|api[ _-]?key|\bask ai\b/i);
    expect(mainText()).not.toContain(TEXT.advice.engineError);
    expect(mainEl().querySelectorAll('[data-ai], [data-coach]')).toHaveLength(0);
    expect(
      Array.from(mainEl().querySelectorAll('a')).map((anchor) => anchor.getAttribute('href')),
    ).toEqual(expect.not.arrayContaining(['/coach', '/ai']));
    expect(fetchDouble?.nonHealthUrls()).toStrictEqual([]);
  });
});
