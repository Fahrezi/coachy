import { userSettingsSchema, type Plan, type UserSettings } from '@coach/shared';
import {
  COLLECTION_NAMES,
  type CollectionName,
  type ExportBlob,
  type StorageAdapter,
  type SyncableRecord,
} from '@coach/storage';
import { describe, expect, it } from 'vitest';

import { buildPlanIcs } from '../../../../packages/planner/src/index';
import type { AppServices } from '../app/services';
import { loadPlanIcs } from './planIcsExport';

const NOW = '2026-12-24T14:16:13+07:00';
const RECORD_TIME = '2026-12-24T07:16:13.000Z';

const PLAN: Plan = {
  id: '01J000000000000000000000P1',
  schemaVersion: 1,
  createdAt: RECORD_TIME,
  updatedAt: RECORD_TIME,
  deletedAt: null,
  templateId: 'template',
  version: 3,
  inputHash: 'hash',
  weeks: [
    {
      weekNo: 1,
      phase: 'base',
      startDate: '2026-12-21',
      plannedKm: 10,
      isRecovery: false,
      sessions: [
        {
          id: '01J000000000000000000000S1',
          weekNo: 1,
          day: 'tue',
          date: '2026-12-22',
          slot: 'quality',
          kind: 'interval',
          title: 'Intervals',
          plannedDistanceM: 10_000,
          targets: [{ label: 'tempo', paceSecPerKm: 360 }],
          strengthTemplate: null,
          templateSessionId: null,
        },
      ],
    },
  ],
};

const SETTINGS: UserSettings = {
  id: '01J000000000000000000000X1',
  schemaVersion: 1,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  deletedAt: null,
  timezone: 'Europe/Berlin',
  units: 'metric',
  defaultSessionTimes: { quality: '06:15', long: '05:00', strength: '18:00' },
  ai: { enabled: false, monthlyCallBudget: 20 },
};

function collections(): Record<CollectionName, SyncableRecord[]> {
  const empty = {} as Record<CollectionName, SyncableRecord[]>;
  for (const name of COLLECTION_NAMES) {
    empty[name] = [];
  }
  return empty;
}

function servicesWith(rows: Partial<Record<CollectionName, readonly unknown[]>>): AppServices {
  const adapter: StorageAdapter = {
    read: (async () => null) as unknown as StorageAdapter['read'],
    write: async () => undefined,
    list: async (collection) => [...(rows[collection] ?? [])] as SyncableRecord[],
    delete: async () => undefined,
    export: async (): Promise<ExportBlob> => ({
      schemaVersion: 2,
      exportedAt: NOW,
      checksum: `sha256:${'0'.repeat(64)}`,
      collections: collections(),
    }),
    import: async () => ({ added: 0, updated: 0, deleted: 0, skipped: 0 }),
    onChange: () => () => undefined,
  };

  return { adapter, now: () => NOW, timeZone: 'Asia/Jakarta' };
}

describe('loadPlanIcs', () => {
  it('returns null when no valid plan is stored', async () => {
    await expect(loadPlanIcs(servicesWith({ settings: [SETTINGS] }))).resolves.toBeNull();
  });

  it('uses the newest stored plan, settings timezone and session times through buildPlanIcs', async () => {
    const services = servicesWith({
      plans: [{ ...PLAN, updatedAt: '2026-12-01T00:00:00.000Z' }, PLAN],
      settings: [SETTINGS],
    });
    const payload = await loadPlanIcs(services);
    const oracle = buildPlanIcs({
      plan: PLAN,
      timeZone: SETTINGS.timezone,
      defaultSessionTimes: SETTINGS.defaultSessionTimes,
      now: NOW,
    });

    expect(payload).toStrictEqual({
      filename: 'running-coach-plan.ics',
      content: oracle.content,
      eventCount: 1,
    });
  });

  it('falls back to services.timeZone and the default session times when settings are absent', async () => {
    const services = servicesWith({ plans: [PLAN] });
    const payload = await loadPlanIcs(services);
    const oracle = buildPlanIcs({
      plan: PLAN,
      timeZone: 'Asia/Jakarta',
      defaultSessionTimes: { quality: '05:30', long: '05:00', strength: '18:00' },
      now: NOW,
    });

    expect(payload?.content).toBe(oracle.content);
  });

  it('ignores a stored settings row that fails userSettingsSchema', async () => {
    expect(userSettingsSchema.safeParse({ id: 'broken' }).success).toBe(false);
    const services = servicesWith({
      plans: [PLAN],
      settings: [{ ...SETTINGS, timezone: '' }],
    });
    const payload = await loadPlanIcs(services);
    const oracle = buildPlanIcs({
      plan: PLAN,
      timeZone: 'Asia/Jakarta',
      defaultSessionTimes: { quality: '05:30', long: '05:00', strength: '18:00' },
      now: NOW,
    });

    expect(payload?.content).toBe(oracle.content);
  });

  it('rejects with the builder RangeError for an invalid stored timezone', async () => {
    const services = servicesWith({
      plans: [PLAN],
      settings: [{ ...SETTINGS, timezone: 'Mars/Olympus' }],
    });

    await expect(loadPlanIcs(services)).rejects.toBeInstanceOf(RangeError);
  });
});
