/**
 * F02 — synthetic fixtures and doubles for the 7B run review flow.
 *
 * Sources, never the implementation: the feature card
 * (`docs/reports/phase-07/features/F02-run-review.md`: REQ-F02-1..10, AC-F02-1..12),
 * the phase 07 plan §Interface Contracts, DR-84 (mounting), DR-85 (jsdom
 * interaction counts), DR-86 (drafts and save semantics), DR-87 (the noon anchor
 * and one translation file) and DR-88 (test layout).
 *
 * Determinism (card §Required Test Coverage): every instant, zone, id and store is
 * injected; there is no network, no IndexedDB, no Wall clock and no unseeded
 * randomness. The store, session, plan, activity and draft doubles are the F01
 * ones (a QA-owned sibling suite) and are reused rather than re-written, so the
 * seam a F02 screen sees is exactly the seam F01 proved.
 *
 * Anchor arithmetic (DR-87, `Asia/Jakarta` = UTC+7 all year, reused from F01):
 * - the session dated `2026-12-07` anchors its `late` clock at local noon
 *   = `2026-12-07T05:00:00.000Z` (the DR-87 anchor) and its pending window opens
 *   at local midnight = `2026-12-06T17:00:00.000Z`;
 * - `FIXED_NOW` is `2026-12-07T06:00:00.000Z`, i.e. local 13:00 / 1 h past the
 *   anchor, so a review written now stores `lateByHours: 1`.
 */
import type { Activity, PainEntry, RunReview } from '@coach/shared';

import type { ReviewDraft } from '../../../apps/web/src/reviews/draft';
import type { ReviewServices } from '../../../apps/web/src/reviews/services';
import type { ReviewStore } from '../../../apps/web/src/reviews/store';
import {
  DRAFT_ID,
  FIXED_NOW,
  FIXED_TIME_ZONE,
  PLAN_ID,
  REVIEW_ID,
  RUN_TODAY_ID,
  TODAY_ANCHOR,
  ULID_PATTERN,
  XSS_TITLE,
  captureRejection,
  captureSyncThrow,
  createFakeReviewStore,
  createHarness,
  flattenStrings,
  makeDraftForm,
  makeDraftRow,
  makePlan,
  makeRunReview,
  makeServices,
  makeSession,
  matchesTranslationValue,
  runToday,
  seededIntegers,
  type FakeReviewStore,
  type FakeReviewStoreSeed,
} from '../f01-review-data-seam/f01-fixtures';

export {
  DRAFT_ID,
  FIXED_NOW,
  FIXED_TIME_ZONE,
  PLAN_ID,
  REVIEW_ID,
  RUN_TODAY_ID,
  TODAY_ANCHOR,
  ULID_PATTERN,
  XSS_TITLE,
  captureRejection,
  captureSyncThrow,
  createFakeReviewStore,
  createHarness,
  flattenStrings,
  makeDraftForm,
  makeDraftRow,
  makePlan,
  makeRunReview,
  makeServices,
  makeSession,
  matchesTranslationValue,
  runToday,
  seededIntegers,
};

export type { FakeReviewStore, FakeReviewStoreSeed, ReviewDraft, ReviewServices, ReviewStore };

/* -------------------------------------------------------------------------- */
/* The clock at a later instant (AC-F02-9: `lateByHours` is recomputed)      */
/* -------------------------------------------------------------------------- */

/** `TODAY_ANCHOR + 13 h`: local 01:00 the next day, so a save stores `lateByHours: 13`. */
export const LATE_13H_NOW = '2026-12-07T18:00:00.000Z';

/** `TODAY_ANCHOR + 25 h`: a review written a day late keeps its own recomputed value. */
export const LATE_25H_NOW = '2026-12-08T06:00:00.000Z';

/* -------------------------------------------------------------------------- */
/* Activity double (REQ-F02-8: the matched activity id)                       */
/* -------------------------------------------------------------------------- */

export const ACTIVITY_ID = '01ARZ3NDEKTSV4RRFFQ69G5FD0';

/** A synthetic run activity matching the "today" session by local date. */
export function makeActivity(overrides: Partial<Activity> = {}): Activity {
  return {
    id: ACTIVITY_ID,
    schemaVersion: 1,
    createdAt: FIXED_NOW,
    updatedAt: FIXED_NOW,
    deletedAt: null,
    source: 'manual',
    startTime: '2026-12-07T05:00:00.000Z',
    localDate: '2026-12-07',
    distanceM: 8_000,
    movingTimeS: 2_700,
    avgHr: null,
    maxHr: null,
    cadence: null,
    elevationGainM: null,
    rpe: null,
    painFlag: false,
    note: null,
    plannedSessionId: null,
    fileSha256: null,
    laps: [],
    ...overrides,
  } as Activity;
}

/* -------------------------------------------------------------------------- */
/* Pain entries (Review §2.2, §5)                                            */
/* -------------------------------------------------------------------------- */

/** One pain entry; the derived level of this default is `niggle` (severity 3, ache). */
export function makePainEntry(overrides: Partial<PainEntry> = {}): PainEntry {
  return {
    area: 'calf',
    side: 'left',
    severity: 3,
    character: 'ache',
    when: 'during',
    effect: 'none',
    ...overrides,
  } as PainEntry;
}

/* -------------------------------------------------------------------------- */
/* The run review form state (card §Interface Contract: `RunReviewFormState`) */
/* -------------------------------------------------------------------------- */

/**
 * The form-state shape the card fixes behaviour for, taken from the one place the
 * field set is documented: the F01 draft form schema (`reviews/draft.ts`), which
 * autosave stores on every change (DR-86) and which therefore mirrors the run
 * form's own fields. Every field is optional so a partially filled form (exactly
 * what a draft holds) can be built.
 */
export interface RunReviewFormLike {
  readonly [field: string]: unknown;
  feltStrength?: number | null;
  rpe?: number | null;
  completion?: string;
  completionReason?: string;
  painLabel?: string;
  pain?: readonly Record<string, unknown>[];
  legSoreness?: number;
  challenges?: readonly string[];
  tank?: string;
  sleepQuality?: number;
  note?: string;
}

/**
 * A fresh form state, mirroring `emptyRunReviewForm()`: both required fields empty,
 * every optional answer `null`/`[]`/`''`, and no anchoring (Review §1.6).
 */
export function makeForm(overrides: RunReviewFormLike = {}): RunReviewFormLike {
  return {
    feltStrength: null,
    rpe: null,
    completion: null,
    completionReason: null,
    painLabel: null,
    pain: [],
    legSoreness: null,
    challenges: [],
    tank: null,
    sleepQuality: null,
    note: '',
    ...overrides,
  };
}

/** A form with both required fields set (the quick path completed). */
export function makeQuickForm(
  feltStrength: number | null = 3,
  rpe: number | null = 6,
): RunReviewFormLike {
  return makeForm({ feltStrength, rpe });
}

/* -------------------------------------------------------------------------- */
/* Untrusted notes and boundaries (AC-F02-6)                                 */
/* -------------------------------------------------------------------------- */

/** Exactly the 200-character bound of Review §2.1 (the longest accepted note). */
export const NOTE_200 = 'n'.repeat(200);

/** One character past the bound: `safeTextSchema(200)` refuses it. */
export const NOTE_201 = 'n'.repeat(201);

/** A note carrying a script payload: it must stay inert text. */
export const XSS_NOTE = '<script>alert(1)</script>';

/** A note with C0/C1 control characters the shared text schema strips. */
export const CONTROL_CHAR_NOTE = 'a\u0000b\u0001c\u001b\u007fd';

/** Notes that must never become markup (rendered as text; stored verbatim). */
export const XSS_NOTES = [
  XSS_NOTE,
  '</script><img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
] as const;

/* -------------------------------------------------------------------------- */
/* Recording store (REQ-F02-6/REQ-F02-7: what a save actually passed)        */
/* -------------------------------------------------------------------------- */

export interface RecordingHarness {
  readonly store: ReviewStore;
  readonly services: ReviewServices;
  readonly rows: FakeReviewStore['rows'];
  /** Every value passed to `saveDraft`, in order (the fake store upserts by id/targetKey). */
  readonly savedDrafts: ReviewDraft[];
  /** Every value passed to `saveRunReview`, in order. */
  readonly savedReviews: RunReview[];
  /** Every method call, in order. */
  readonly calls: FakeReviewStore['calls'];
  failNext(method: Parameters<FakeReviewStore['failNext']>[0], error: Error): void;
}

/**
 * A fake store that also records the **arguments** of the two writes the card
 * pins: the draft row (`targetKey`, so one row per target is observable) and the
 * review record (so an edit can be checked for `id`/`createdAt`/`updatedAt`
 * without the second write hiding the first).
 */
export function createRecordingHarness(seed: FakeReviewStoreSeed = {}): RecordingHarness {
  const base = createFakeReviewStore(seed);
  const savedDrafts: ReviewDraft[] = [];
  const savedReviews: RunReview[] = [];

  const store: ReviewStore = {
    ...base,
    async saveDraft(draft: ReviewDraft): Promise<void> {
      savedDrafts.push({ ...draft });
      await base.saveDraft(draft);
    },
    async saveRunReview(review: RunReview): Promise<void> {
      savedReviews.push({ ...review });
      await base.saveRunReview(review);
    },
  };

  return {
    store,
    services: makeServices(store),
    rows: base.rows,
    savedDrafts,
    savedReviews,
    calls: base.calls,
    failNext: (method, error): void => {
      base.failNext(method, error);
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Contract resolution (the card fixes the shapes, not every spelling)       */
/* -------------------------------------------------------------------------- */

/**
 * Resolve one contracted export from a module under test.
 *
 * The card names the module and the export; this helper only exists so a missing
 * export fails with the whole export list instead of `undefined is not a
 * function`, and so a component may be a named or the default export. It never
 * silently substitutes a different behaviour: everything it accepts is a function
 * named exactly as the card names it (or, for components only, a `*Screen`/
 * `*Details` shaped default).
 */
export function requireExport<T>(
  module: unknown,
  names: readonly string[],
  what: string,
  fallbackPattern?: RegExp,
): T {
  const entries = Object.entries(module as Record<string, unknown>);

  for (const name of names) {
    const value = (module as Record<string, unknown>)[name];
    if (typeof value === 'function') {
      return value as T;
    }
  }

  if (fallbackPattern !== undefined) {
    const named = entries.find(
      ([name, value]) => typeof value === 'function' && fallbackPattern.test(name),
    );
    if (named !== undefined) {
      return named[1] as T;
    }
  }

  throw new Error(
    `${what} is not exported as a function; exports found: ${entries
      .map(([name]) => name)
      .join(', ')}`,
  );
}
