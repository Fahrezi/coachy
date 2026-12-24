/**
 * The "Load demo data" loader (F02; REQ-F02-4, REQ-F02-5, REQ-F02-7, REQ-F02-10).
 *
 * `loadDemoData(services)` is the only place the button writes. It derives the Monday 12 weeks
 * before the local date of `services.now()` in `services.timeZone` through the shared date
 * helpers, generates the deterministic 12-week dataset from the `@coach/shared` barrel and writes
 * every record through the injected `services.adapter` only, into the ten collections listed in
 * `demoDataWrites` (names from `COLLECTION_NAMES`, in its order). Nothing else is written: no
 * advice, adjustment, draft or sync-queue row, and no record outside those ten collections.
 *
 * `generateDemoData` owns every id and every record timestamp (deterministic for the seed, start
 * date and 12-week length), so the loader reads no clock for records and a repeat load writes the
 * same ids again — an upsert through `adapter.write`, so a second load adds no duplicate records.
 * The generator's lap rows carry no record envelope of their own; `lapRecords` lifts each one with
 * a deterministic id derived from its activity id and that activity's generated timestamps.
 *
 * `hasExistingData(services)` is the non-destructive guard: the button asks it before writing and
 * asks for confirmation first when any record is already stored in one of those ten collections,
 * so existing records are never deleted and are never replaced except by ids this loader wrote
 * itself.
 *
 * This module imports no adapter implementation, performs no network access, reads no browser
 * storage and writes no log. A failing read or write rejects the returned promise; the component
 * turns that into one fixed error line.
 */
import {
  DEMO_SEED,
  demoDatasetCounts,
  generateDemoData,
  isValidLocalDate,
  mondayOfWeek,
  toLocalDate,
  type DemoData,
  type DemoDataCounts,
} from '@coach/shared';
import {
  COLLECTION_NAMES,
  type CollectionName,
  type StorageAdapter,
  type SyncableRecord,
} from '@coach/storage';

import type { AppServices } from '../app/services';

const DAYS_PER_WEEK = 7;
/** The demo dataset length the button loads: the 12-week review dataset. */
const DEMO_DATA_WEEKS = 12;
/** Week 1 starts this many days before the Monday of the current local week. */
const DEMO_DATA_START_OFFSET_DAYS = DEMO_DATA_WEEKS * DAYS_PER_WEEK;

/** The names of the ten collections the loader writes and guards (REQ-F02-4, REQ-F02-10). */
const DEMO_COLLECTION_NAMES: readonly string[] = [
  'profile',
  'plans',
  'activities',
  'laps',
  'strength',
  'settings',
  'runReviews',
  'strengthReviews',
  'followUps',
  'weeklyReviews',
];

/** The ten demo collections in `COLLECTION_NAMES` order; nothing else is ever read or written. */
const DEMO_DATA_COLLECTIONS: readonly CollectionName[] = Object.freeze(
  COLLECTION_NAMES.filter((name) => DEMO_COLLECTION_NAMES.includes(name)),
);

/** One collection write: the collection name and the records written to it, in order. */
type DemoCollectionWrite = readonly [CollectionName, readonly SyncableRecord[]];

/** A stored lap row: the generator's lap fields plus the record envelope and its activity link. */
interface DemoLapRecord extends SyncableRecord {
  readonly activityId: string;
  readonly index: number;
  readonly distanceM: number;
  readonly durationS: number;
  readonly avgHr: number | null;
}

/**
 * True when any record is already stored in one of the ten collections the loader writes; every
 * check is a one-row list read. Nothing outside those ten is read or written, so a store holding
 * only an advice, adjustment, draft or sync-queue row does not block a first click.
 */
export async function hasExistingData(services: AppServices): Promise<boolean> {
  for (const collection of DEMO_DATA_COLLECTIONS) {
    const existing = await services.adapter.list(collection, { limit: 1 });

    if (existing.length > 0) {
      return true;
    }
  }

  return false;
}

/**
 * Write the 12-week demo dataset into the ten demo collections through `services.adapter` only
 * and return `demoDatasetCounts` for the generated dataset. Every id and record timestamp is the
 * generator's, so a repeat call updates the same records instead of adding new ones.
 */
export async function loadDemoData(services: AppServices): Promise<DemoDataCounts> {
  const startDate = demoStartDate(services);
  const data = generateDemoData({ seed: DEMO_SEED, startDate, weeks: DEMO_DATA_WEEKS });

  for (const [collection, records] of demoDataWrites(data)) {
    await writeRecords(services.adapter, collection, records);
  }

  return demoDatasetCounts(data);
}

/** The Monday that starts week 1: 12 whole weeks before the current local week's Monday. */
function demoStartDate(services: AppServices): string {
  const localToday = toLocalDate(services.now(), services.timeZone);
  const mondayOfThisWeek = mondayOfWeek(localToday);

  return shiftLocalDate(mondayOfThisWeek, -DEMO_DATA_START_OFFSET_DAYS);
}

/**
 * Every record the loader writes, grouped by the ten demo collections. The goal record shares the
 * `profile` collection with the fitness profile (the app's onboarding helpers read both from that
 * one collection) and the strength sessions live in `strength`.
 */
function demoDataWrites(data: DemoData): readonly DemoCollectionWrite[] {
  return [
    ['profile', [data.profile, data.goal]],
    ['plans', [data.plan]],
    ['activities', data.activities],
    ['laps', lapRecords(data)],
    ['strength', data.strengthSessions],
    ['settings', [data.settings]],
    ['runReviews', data.runReviews],
    ['strengthReviews', data.strengthReviews],
    ['followUps', data.followUps],
    ['weeklyReviews', data.weeklyReviews],
  ];
}

/**
 * One stored record per generated lap: the lap fields plus an envelope. A generator lap carries no
 * record envelope of its own (it lives inside its activity), so the record id is derived from the
 * parent activity's own generated id and the lap index, and the record timestamps are the parent
 * activity's generated timestamps. Nothing comes from a clock, so the ids are stable across runs
 * and a repeat load upserts the same lap rows.
 */
function lapRecords(data: DemoData): readonly SyncableRecord[] {
  const records: DemoLapRecord[] = [];

  for (const activity of data.activities) {
    for (const lap of activity.laps) {
      records.push({
        id: `${activity.id}-lap-${String(lap.index)}`,
        schemaVersion: activity.schemaVersion,
        createdAt: activity.createdAt,
        updatedAt: activity.updatedAt,
        deletedAt: null,
        activityId: activity.id,
        index: lap.index,
        distanceM: lap.distanceM,
        durationS: lap.durationS,
        avgHr: lap.avgHr,
      });
    }
  }

  return records;
}

async function writeRecords(
  adapter: StorageAdapter,
  collection: CollectionName,
  records: readonly SyncableRecord[],
): Promise<void> {
  for (const record of records) {
    await adapter.write(collection, record);
  }
}

const CIVIL_EPOCH_OFFSET_DAYS = 719_468;
const DAYS_PER_400_YEARS = 146_097;

/**
 * Shift a `YYYY-MM-DD` local calendar date by whole days with pure integer civil-date arithmetic
 * (the public-domain days-from-civil algorithm), so neither the host timezone nor a clock can
 * move the result.
 */
function shiftLocalDate(localDate: string, days: number): string {
  if (!isValidLocalDate(localDate)) {
    throw new RangeError('loadDemoData: expected a local date as YYYY-MM-DD');
  }

  const year = Number(localDate.slice(0, 4));
  const month = Number(localDate.slice(5, 7));
  const day = Number(localDate.slice(8, 10));
  const shifted = civilFromDays(daysFromCivil(year, month, day) + days);

  return `${pad(shifted.year, 4)}-${pad(shifted.month, 2)}-${pad(shifted.day, 2)}`;
}

interface CivilDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

function daysFromCivil(year: number, month: number, day: number): number {
  const adjustedYear = month <= 2 ? year - 1 : year;
  const era = Math.floor(adjustedYear / 400);
  const yearOfEra = adjustedYear - era * 400;
  const adjustedMonth = month + (month > 2 ? -3 : 9);
  const dayOfYear = Math.floor((153 * adjustedMonth + 2) / 5) + day - 1;
  const dayOfEra =
    yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear;

  return era * DAYS_PER_400_YEARS + dayOfEra - CIVIL_EPOCH_OFFSET_DAYS;
}

function civilFromDays(days: number): CivilDate {
  const shifted = days + CIVIL_EPOCH_OFFSET_DAYS;
  const era = Math.floor(shifted / DAYS_PER_400_YEARS);
  const dayOfEra = shifted - era * DAYS_PER_400_YEARS;
  const yearOfEra = Math.floor(
    (dayOfEra -
      Math.floor(dayOfEra / 1_460) +
      Math.floor(dayOfEra / 36_524) -
      Math.floor(dayOfEra / 146_096)) /
      365,
  );
  const year = yearOfEra + era * 400;
  const dayOfYear =
    dayOfEra - (365 * yearOfEra + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100));
  const adjustedMonth = Math.floor((5 * dayOfYear + 2) / 153);
  const day = dayOfYear - Math.floor((153 * adjustedMonth + 2) / 5) + 1;
  const month = adjustedMonth + (adjustedMonth < 10 ? 3 : -9);

  return { year: year + (month <= 2 ? 1 : 0), month, day };
}

function pad(value: number, width: number): string {
  return String(value).padStart(width, '0');
}
