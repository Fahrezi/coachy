/**
 * Phase 10 F02 — export data seam acceptance (AC-F02-2, AC-F02-3, AC-F02-5, AC-F02-9;
 * REQ-F02-2, REQ-F02-5, REQ-F02-8; DR-122 items 10–11).
 *
 * `loadPlanIcs(services)` is driven against a recording in-memory `StorageAdapter`:
 * newest plan through `loadPlanRecords`, newest schema-valid `UserSettings`, stored
 * timezone/session times with the documented fallbacks, `services.now()` for
 * `DTSTAMP`, and generation only through the F01 `buildPlanIcs` oracle. Nothing is
 * written, fetched or logged.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { loadPlanIcs } from '../../../apps/web/src/calendar/planIcsExport';
import type { PlanIcsSessionTimes } from '@coach/planner';

import {
  CUSTOM_TIMES,
  DEFAULT_TIMES,
  FALLBACK_ZONE,
  ICS_FILENAME,
  LONG_SESSION_ID,
  NOW,
  NOW_BASIC_UTC,
  OLD_PLAN_ID,
  PLAN_ID,
  QUALITY_SESSION_ID,
  STORED_ZONE,
  STRENGTH_SESSION_ID,
  XSS_CONTROL,
  XSS_IMG,
  XSS_SCRIPT,
  createMemoryAdapter,
  makeManyWeekPlan,
  makePlan,
  makeServices,
  makeSettings,
  makeSingleSessionPlan,
  oracleIcs,
  renameSession,
  ulid,
} from './f02-fixtures';

const noopConsole = (): ReturnType<typeof vi.spyOn>[] =>
  (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) => vi.spyOn(console, method));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AC-F02-2/AC-F02-4 — loadPlanIcs returns null when no valid plan is stored', () => {
  it('returns null for an empty plan collection even when settings are stored', async () => {
    const adapter = createMemoryAdapter({ settings: [makeSettings()] });
    const payload = await loadPlanIcs(makeServices(adapter.adapter));

    expect(payload).toBeNull();
  });

  it('returns null when every stored plan row fails validation', async () => {
    const malformed = { ...makePlan(), weeks: [] };
    const adapter = createMemoryAdapter({ plans: [malformed], settings: [makeSettings()] });
    const payload = await loadPlanIcs(makeServices(adapter.adapter));

    expect(payload).toBeNull();
  });

  it('skips a malformed plan row and uses the valid one', async () => {
    const valid = makePlan();
    const malformedNewer = {
      ...makePlan(),
      id: ulid(700),
      updatedAt: '2026-12-23T00:00:00.000Z',
      weeks: [],
    };
    const adapter = createMemoryAdapter({
      plans: [malformedNewer, valid],
      settings: [makeSettings()],
    });
    const payload = await loadPlanIcs(makeServices(adapter.adapter));
    const oracle = oracleIcs({
      plan: valid,
      timeZone: STORED_ZONE,
      defaultSessionTimes: CUSTOM_TIMES,
    });

    expect(payload).not.toBeNull();
    expect(payload?.content).toBe(oracle.content);
  });
});

describe('AC-F02-2/AC-F02-3 — newest plan and newest settings through buildPlanIcs', () => {
  it('uses the newest plan by updatedAt and ignores the older version', async () => {
    const newer = makePlan({ updatedAt: '2026-12-20T00:00:00.000Z', version: 4 });
    const older = makePlan({
      id: OLD_PLAN_ID,
      updatedAt: '2026-10-01T00:00:00.000Z',
      version: 1,
    });
    const adapter = createMemoryAdapter({
      plans: [older, newer],
      settings: [makeSettings()],
    });
    const payload = await loadPlanIcs(makeServices(adapter.adapter));
    const oracle = oracleIcs({
      plan: newer,
      timeZone: STORED_ZONE,
      defaultSessionTimes: CUSTOM_TIMES,
    });

    expect(payload?.content).toBe(oracle.content);
    expect(payload?.content).not.toBe(
      oracleIcs({ plan: older, timeZone: STORED_ZONE, defaultSessionTimes: CUSTOM_TIMES }).content,
    );
  });

  it('breaks an updatedAt tie between plans by the lower id (the newest-record rule)', async () => {
    const tie = '2026-12-21T00:00:00.000Z';
    const lowId = renameSession(
      makePlan({ id: ulid(20), updatedAt: tie }),
      QUALITY_SESSION_ID,
      'lower id plan',
    );
    const highId = renameSession(
      makePlan({ id: ulid(21), updatedAt: tie }),
      QUALITY_SESSION_ID,
      'higher id plan',
    );
    const adapter = createMemoryAdapter({
      plans: [highId, lowId],
      settings: [makeSettings()],
    });
    const payload = await loadPlanIcs(makeServices(adapter.adapter));
    const oracle = oracleIcs({
      plan: lowId,
      timeZone: STORED_ZONE,
      defaultSessionTimes: CUSTOM_TIMES,
    });

    expect(payload?.content).toBe(oracle.content);
  });

  it('returns the exact filename, eventCount and byte-equal content for stored settings and injected now', async () => {
    const plan = makePlan();
    const settings = makeSettings();
    const adapter = createMemoryAdapter({ plans: [plan], settings: [settings] });
    const payload = await loadPlanIcs(
      makeServices(adapter.adapter, { now: () => NOW, timeZone: FALLBACK_ZONE }),
    );
    const oracle = oracleIcs({
      plan,
      timeZone: STORED_ZONE,
      defaultSessionTimes: CUSTOM_TIMES,
      now: NOW,
    });

    expect(payload).toStrictEqual({
      filename: ICS_FILENAME,
      content: oracle.content,
      eventCount: oracle.eventCount,
    });
    expect(oracle.filename).toBe(ICS_FILENAME);
    expect(payload?.eventCount).toBe(5);
    expect(payload?.content).toContain('DTSTAMP:20261224T051500Z');
    expect(payload?.content).toContain(`DTSTAMP:${NOW_BASIC_UTC}`);
    expect(payload?.content).toContain(`TZID:${STORED_ZONE}`);
    expect(payload?.content).toContain(`X-WR-TIMEZONE:${STORED_ZONE}`);
    expect(payload?.content).toContain(`DTSTART;TZID=${STORED_ZONE}:20261201T061500`);
    expect(payload?.content).toContain(`DTSTART;TZID=${STORED_ZONE}:20261203T193000`);
    expect(payload?.content).toContain(`DTSTART;TZID=${STORED_ZONE}:20261205T054500`);
  });

  it('falls back to services.timeZone and 05:30/05:00/18:00 when no settings are stored', async () => {
    const plan = makePlan();
    const adapter = createMemoryAdapter({ plans: [plan] });
    const payload = await loadPlanIcs(
      makeServices(adapter.adapter, { now: () => NOW, timeZone: FALLBACK_ZONE }),
    );
    const oracle = oracleIcs({
      plan,
      timeZone: FALLBACK_ZONE,
      defaultSessionTimes: DEFAULT_TIMES,
      now: NOW,
    });

    expect(payload?.content).toBe(oracle.content);
    expect(payload?.filename).toBe(ICS_FILENAME);
    expect(payload?.content).toContain(`DTSTART;TZID=${FALLBACK_ZONE}:20261201T053000`);
    expect(payload?.content).toContain(`DTSTART;TZID=${FALLBACK_ZONE}:20261203T180000`);
    expect(payload?.content).toContain(`DTSTART;TZID=${FALLBACK_ZONE}:20261205T050000`);
  });

  it('ignores a stored settings row that fails userSettingsSchema and applies the fallbacks', async () => {
    const plan = makePlan();
    const invalid = { ...makeSettings(), timezone: '' };
    const adapter = createMemoryAdapter({ plans: [plan], settings: [invalid] });
    const payload = await loadPlanIcs(
      makeServices(adapter.adapter, { now: () => NOW, timeZone: FALLBACK_ZONE }),
    );
    const oracle = oracleIcs({
      plan,
      timeZone: FALLBACK_ZONE,
      defaultSessionTimes: DEFAULT_TIMES,
      now: NOW,
    });

    expect(payload?.content).toBe(oracle.content);
  });

  it('uses the newest valid settings row and ignores a newer invalid one', async () => {
    const plan = makePlan();
    const valid = makeSettings({ updatedAt: '2026-11-01T05:00:00.000Z' });
    const invalidNewer = {
      ...makeSettings({ updatedAt: '2026-12-01T00:00:00.000Z' }),
      timezone: '',
    };
    const adapter = createMemoryAdapter({
      plans: [plan],
      settings: [valid, invalidNewer],
    });
    const payload = await loadPlanIcs(makeServices(adapter.adapter));
    const oracle = oracleIcs({
      plan,
      timeZone: STORED_ZONE,
      defaultSessionTimes: CUSTOM_TIMES,
    });

    expect(payload?.content).toBe(oracle.content);
  });

  it('breaks a settings updatedAt tie by the lower id', async () => {
    const plan = makePlan();
    const tie = '2026-12-01T00:00:00.000Z';
    const lowerIdTimes: PlanIcsSessionTimes = { ...CUSTOM_TIMES, quality: '07:00' };
    const lowerId = makeSettings({
      id: ulid(510),
      updatedAt: tie,
      timezone: 'Europe/Berlin',
      defaultSessionTimes: lowerIdTimes,
    });
    const higherId = makeSettings({
      id: ulid(511),
      updatedAt: tie,
      timezone: FALLBACK_ZONE,
      defaultSessionTimes: DEFAULT_TIMES,
    });
    const adapter = createMemoryAdapter({
      plans: [plan],
      settings: [higherId, lowerId],
    });
    const payload = await loadPlanIcs(makeServices(adapter.adapter));
    const oracle = oracleIcs({
      plan,
      timeZone: 'Europe/Berlin',
      defaultSessionTimes: lowerIdTimes,
    });

    expect(payload?.content).toBe(oracle.content);
  });

  it('rejects with the buildPlanIcs RangeError for an invalid stored timezone and returns no payload', async () => {
    const plan = makePlan();
    const invalidZone = makeSettings({ timezone: 'Mars/Olympus' });
    const adapter = createMemoryAdapter({ plans: [plan], settings: [invalidZone] });

    await expect(loadPlanIcs(makeServices(adapter.adapter))).rejects.toBeInstanceOf(RangeError);
    expect(adapter.writes).toHaveLength(0);
    expect(adapter.deletes).toHaveLength(0);
  });
});

describe('AC-F02 boundaries — single session, many weeks and untrusted text', () => {
  it('reflects the single-session and multi-week session counts in eventCount and the file', async () => {
    const singleAdapter = createMemoryAdapter({ plans: [makeSingleSessionPlan()] });
    const single = await loadPlanIcs(makeServices(singleAdapter.adapter));

    expect(single?.eventCount).toBe(1);
    expect(single?.content.match(/BEGIN:VEVENT/g) ?? []).toHaveLength(1);

    const manyPlan = makeManyWeekPlan(4);
    const manyAdapter = createMemoryAdapter({ plans: [manyPlan] });
    const many = await loadPlanIcs(makeServices(manyAdapter.adapter));
    const manyOracle = oracleIcs({
      plan: manyPlan,
      timeZone: FALLBACK_ZONE,
      defaultSessionTimes: DEFAULT_TIMES,
    });

    expect(many?.eventCount).toBe(8);
    expect(many?.content.match(/BEGIN:VEVENT/g) ?? []).toHaveLength(8);
    expect(many?.content).toBe(manyOracle.content);
  });

  it('passes hostile plan text to the builder without re-interpreting it and keeps the oracle output', async () => {
    const hostile = renameSession(
      renameSession(
        renameSession(makePlan(), QUALITY_SESSION_ID, XSS_IMG),
        LONG_SESSION_ID,
        XSS_SCRIPT,
      ),
      STRENGTH_SESSION_ID,
      XSS_CONTROL,
    );
    const adapter = createMemoryAdapter({
      plans: [hostile],
      settings: [makeSettings()],
    });
    const payload = await loadPlanIcs(makeServices(adapter.adapter));
    const oracle = oracleIcs({
      plan: hostile,
      timeZone: STORED_ZONE,
      defaultSessionTimes: CUSTOM_TIMES,
    });

    expect(payload?.content).toBe(oracle.content);
    expect(payload?.content).toContain('BEGIN:VCALENDAR');
    expect(payload?.content.endsWith('\r\n')).toBe(true);
  });
});

describe('AC-F02-9 — the export reads only local data', () => {
  it('writes nothing, deletes nothing, fetches nothing and logs nothing', async () => {
    const fetchMock = vi.fn(() => {
      throw new Error('network is forbidden in F02');
    });
    vi.stubGlobal('fetch', fetchMock);
    const consoleSpies = noopConsole();
    const adapter = createMemoryAdapter({
      plans: [makePlan()],
      settings: [makeSettings()],
    });

    const payload = await loadPlanIcs(makeServices(adapter.adapter));

    expect(payload).not.toBeNull();
    expect(adapter.writes).toHaveLength(0);
    expect(adapter.deletes).toHaveLength(0);
    expect(adapter.lists.map((call) => call.collection)).toContain('plans');
    expect(adapter.lists.map((call) => call.collection)).toContain('settings');
    expect(fetchMock).not.toHaveBeenCalled();

    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });

  it('keeps the same stored plan and settings on a second call (no mutation of the records)', async () => {
    const plan = makePlan();
    const settings = makeSettings();
    const adapter = createMemoryAdapter({ plans: [plan], settings: [settings] });
    const services = makeServices(adapter.adapter);

    const first = await loadPlanIcs(services);
    const second = await loadPlanIcs(services);

    expect(second).toStrictEqual(first);
    expect(adapter.rows('plans')).toStrictEqual([plan]);
    expect(adapter.rows('settings')).toStrictEqual([settings]);
    expect(plan.id).toBe(PLAN_ID);
  });

  it('reads the plans, settings and activities collections through the adapter for one export', async () => {
    const adapter = createMemoryAdapter({
      plans: [makePlan()],
      settings: [makeSettings()],
    });

    await loadPlanIcs(makeServices(adapter.adapter));

    expect(adapter.lists.filter((call) => call.collection === 'settings')).toHaveLength(1);
    expect(adapter.lists.filter((call) => call.collection === 'plans')).toHaveLength(1);
    expect(adapter.lists.filter((call) => call.collection === 'activities')).toHaveLength(1);
  });
});
