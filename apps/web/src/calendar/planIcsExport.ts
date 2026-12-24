import { userSettingsSchema, type UserSettings } from '@coach/shared';

import { buildPlanIcs } from '../../../../packages/planner/src/index';
import type { AppServices } from '../app/services';
import { loadPlanRecords } from '../dashboard/records';
import { pickNewest } from '../onboarding/store';

/**
 * The calendar export data seam for `/plan` and `/settings` (F02, REQ-F02-2, DR-122 item 10).
 *
 * `loadPlanIcs` reads the newest stored `Plan` through `loadPlanRecords` and the newest stored
 * `UserSettings` through the adapter; every settings row is validated with `userSettingsSchema`
 * and a malformed row is ignored so the defaults apply. Generation happens only inside the F01
 * `buildPlanIcs` builder — no `.ics` formatting rule lives in `apps/web`. Nothing here writes,
 * logs, reads the wall clock or touches a network; the caller supplies every value through
 * `AppServices`.
 */
export interface PlanIcsPayload {
  readonly filename: string;
  readonly content: string;
  readonly eventCount: number;
}

/** Fallback wall-clock session times when no stored `UserSettings` values exist (DR-122 item 10). */
const DEFAULT_SESSION_TIMES = { quality: '05:30', long: '05:00', strength: '18:00' } as const;

/** Returns `null` when no valid plan is stored; throws only when a read or the builder fails. */
export async function loadPlanIcs(services: AppServices): Promise<PlanIcsPayload | null> {
  const [records, rawSettings] = await Promise.all([
    loadPlanRecords(services),
    services.adapter.list('settings'),
  ]);
  const plan = records.plan;

  if (plan === null) {
    return null;
  }

  const settings = newestValidSettings(rawSettings);
  const timeZone = settings?.timezone ?? services.timeZone;
  const defaultSessionTimes = settings?.defaultSessionTimes ?? DEFAULT_SESSION_TIMES;
  const result = buildPlanIcs({
    plan,
    timeZone,
    defaultSessionTimes,
    now: services.now(),
  });

  return {
    filename: result.filename,
    content: result.content,
    eventCount: result.eventCount,
  };
}

function newestValidSettings(records: readonly unknown[]): UserSettings | null {
  const valid: UserSettings[] = [];

  for (const record of records) {
    const parsed = userSettingsSchema.safeParse(record);

    if (parsed.success) {
      valid.push(parsed.data);
    }
  }

  return pickNewest(valid);
}
