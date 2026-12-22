import { activitySchema, stripControlChars, type ActivityLap } from '@coach/shared';
import { z } from 'zod';

/**
 * The import draft: everything an import knows about a run *before* it becomes a stored
 * `Activity` (build plan Phase 7 prompt; REQ-F01-1).
 *
 * The draft carries exactly the seven manual-form fields (start time, distance, moving time,
 * average heart rate, RPE, pain flag, note) plus the file-derived measurements, the source, the
 * laps, the file digest and an optional planned-session link. The record envelope (`id`,
 * `schemaVersion`, timestamps, `deletedAt`) and the denormalized `localDate` are **not** part of
 * the draft: they are injected at build time (`buildActivityRecord`), so a parsed file can never
 * choose its own id or clock.
 *
 * Validation reuses the shared `activitySchema` field schemas, so a draft the form accepts is
 * always a record the shared schema accepts — there is no second, looser copy of the bounds.
 */

/** The four import sources (Strava is out of scope, roadmap Phase 15). */
export type ImportSource = 'manual' | 'fit' | 'gpx' | 'tcx';

/** One importing draft of an activity, before the record envelope is added. */
export interface ActivityDraft {
  source: ImportSource;
  startTime: string;
  distanceM: number;
  movingTimeS: number;
  elapsedTimeS: number | null;
  avgHr: number | null;
  maxHr: number | null;
  cadence: number | null;
  elevationGainM: number | null;
  rpe: number | null;
  painFlag: boolean;
  note: string | null;
  laps: ActivityLap[];
  fileSha256: string | null;
  plannedSessionId: string | null;
}

/** One validation complaint: the offending field path and a bounded, value-free message. */
export interface ActivityDraftIssue {
  readonly path: string;
  readonly message: string;
}

/** A hard bound on any single issue message, so a validation error stays a short line. */
const MAX_ISSUE_MESSAGE_LENGTH = 120;

/** A hard bound on a reported field path (a hostile key name cannot grow it). */
const MAX_ISSUE_PATH_LENGTH = 80;

/**
 * The shared field schemas, reused as-is. `elapsedTimeS` shares the duration bounds with
 * `movingTimeS`: the stored record makes it optional (no elapsed time recorded), while a draft
 * uses `null` for "not recorded" because every draft field is present.
 */
const recordShape = activitySchema.shape;

const draftShape = {
  source: z.enum(['manual', 'fit', 'gpx', 'tcx']),
  startTime: recordShape.startTime,
  distanceM: recordShape.distanceM,
  movingTimeS: recordShape.movingTimeS,
  elapsedTimeS: recordShape.movingTimeS.nullable(),
  avgHr: recordShape.avgHr,
  maxHr: recordShape.maxHr,
  cadence: recordShape.cadence,
  elevationGainM: recordShape.elevationGainM,
  rpe: recordShape.rpe,
  painFlag: recordShape.painFlag,
  note: recordShape.note,
  laps: recordShape.laps,
  fileSha256: recordShape.fileSha256,
  plannedSessionId: recordShape.plannedSessionId,
};

/**
 * A draft rejected by validation. Carries the field paths and bounded messages only — never the
 * submitted values, never the note text (AGENTS.md: free text is untrusted; DR-75 item 11).
 */
export class ActivityDraftError extends Error {
  readonly issues: readonly ActivityDraftIssue[];

  constructor(issues: readonly ActivityDraftIssue[]) {
    const suffix = issues.length === 1 ? 'field rejected' : 'fields rejected';
    super(`Invalid activity draft: ${String(issues.length)} ${suffix}`);
    this.name = 'ActivityDraftError';
    this.issues = issues;
  }
}

/**
 * The raw draft schema: strict (unknown keys are rejected), fail-closed (out-of-range values are
 * rejected instead of clamped) and free of `undefined` (a missing measurement is `null`).
 *
 * `note` keeps the untrusted-text treatment of the shared schema: at most 200 characters, then
 * control characters stripped; HTML/script text is kept verbatim as data and is never interpreted
 * here.
 */
const draftRecordSchema = z.strictObject(draftShape);

/**
 * The draft schema the app validates against.
 *
 * It is the raw schema above with both error surfaces curated, so every caller gets the same
 * value-free, bounded report:
 *  - `parse` throws `ActivityDraftError` (`{ path, message }[]`, dotted paths);
 *  - `safeParse` returns a `ZodError` whose issues carry one entry per offending field and one
 *    entry per unknown key *on that key's path* (zod groups unknown keys on the object path).
 * Every message is control-character stripped, whitespace-collapsed and truncated, so a hostile
 * key name or a pasted URL can never echo a value back into the UI or a log.
 */
export const activityDraftSchema: z.ZodType<ActivityDraft> = withCuratedErrors(draftRecordSchema);

/**
 * Validate untrusted input as a draft, throwing `ActivityDraftError`. F03/F04 call this on the
 * submitted preview/form values; it is the same schema, so there is one validation contract.
 */
export function parseActivityDraft(input: unknown): ActivityDraft {
  return activityDraftSchema.parse(input);
}

/** One curated issue, before it is shaped for either error surface. */
interface CuratedIssue {
  readonly segments: PropertyKey[];
  readonly message: string;
}

const UNRECOGNIZED_FIELD_MESSAGE = 'Unrecognized field';

/**
 * Re-shape a zod schema's raw issues: unknown keys become one issue per key on the key's own path,
 * every message is sanitized and bounded, and nothing is dropped beyond the value echo.
 */
function curateIssues(
  issues: readonly { code: string; path: PropertyKey[]; message: string; keys?: unknown }[],
): CuratedIssue[] {
  const curated: CuratedIssue[] = [];

  for (const issue of issues) {
    // Zod names the offending keys in its own message, and a key is attacker-controlled text (it
    // could be a URL). Report the rejection per key without repeating the key in the message.
    if (issue.code === 'unrecognized_keys' && Array.isArray(issue.keys)) {
      for (const key of issue.keys) {
        curated.push({
          segments: [bound(String(key), MAX_ISSUE_PATH_LENGTH)],
          message: UNRECOGNIZED_FIELD_MESSAGE,
        });
      }
      continue;
    }

    curated.push({
      segments: issue.path.map((segment) => bound(String(segment), MAX_ISSUE_PATH_LENGTH)),
      message: bound(issue.message, MAX_ISSUE_MESSAGE_LENGTH),
    });
  }

  return curated;
}

/**
 * Attach the curated error surface to the real zod schema, so it stays zod-shaped for every other
 * consumer (`instanceof z.ZodType`, `.shape`, composition) while its errors stay bounded.
 */
function withCuratedErrors(schema: z.ZodType<ActivityDraft>): z.ZodType<ActivityDraft> {
  const rawSafeParse = schema.safeParse.bind(schema);

  schema.parse = (input: unknown): ActivityDraft => {
    const result = rawSafeParse(input);
    if (result.success) {
      return result.data;
    }

    throw new ActivityDraftError(
      curateIssues(result.error.issues).map((issue) => ({
        path: issue.segments.map((segment) => String(segment)).join('.'),
        message: issue.message,
      })),
    );
  };

  schema.safeParse = (input: unknown) => {
    const result = rawSafeParse(input);
    if (result.success) {
      return result;
    }

    // A fresh `ZodError` with the curated issue list: one entry per field, one per unknown key on
    // that key's own path, sanitized and bounded messages. The assertion is bookkeeping only —
    // zod types a constructed error's phantom `type` as `unknown`.
    const error = new z.ZodError(
      curateIssues(result.error.issues).map((issue) => ({
        code: 'custom' as const,
        path: issue.segments,
        message: issue.message,
      })),
    ) as z.ZodError<ActivityDraft>;

    return { success: false, error };
  };

  return schema;
}

function bound(text: string, max: number): string {
  return stripControlChars(text).replace(/\s+/g, ' ').trim().slice(0, max);
}
