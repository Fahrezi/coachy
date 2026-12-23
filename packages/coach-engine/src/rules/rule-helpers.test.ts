import { describe, expect, it } from 'vitest';

import type {
  Activity,
  NextDayFollowUp,
  PlannedSession,
  PlanWeek,
  StrengthReview,
  StrengthSession,
} from '@coach/shared';

import {
  activityPaceSecPerKm,
  addDays,
  classifyActivity,
  classifySession,
  daysBetween,
  followUpsForStrengthSession,
  formatDuration,
  formatPace,
  isLongSession,
  isQualitySession,
  parseNow,
  RULE_THRESHOLDS,
  tryLocalDateDayNumber,
  weekdayOf,
} from './rule-helpers';
import type { PlannedSessionEntry } from './rule-helpers';
import type { EvaluateContext } from '../types';

function contextWithNow(now: string): EvaluateContext {
  return { now } as EvaluateContext;
}

function activityAt(
  distanceM: number,
  movingTimeS: number,
  overrides: Partial<Activity> = {},
): Activity {
  return {
    id: 'S0000000000000000000000001',
    schemaVersion: 1,
    createdAt: '2026-12-14T08:00:00.000Z',
    updatedAt: '2026-12-14T08:00:00.000Z',
    deletedAt: null,
    source: 'manual',
    startTime: '2026-12-13T06:00:00.000Z',
    localDate: '2026-12-13',
    distanceM,
    movingTimeS,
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
  };
}

const ENVELOPE = {
  schemaVersion: 1 as const,
  createdAt: '2026-12-14T08:00:00.000Z',
  updatedAt: '2026-12-14T08:00:00.000Z',
  deletedAt: null,
} as const;

function planId(n: number): string {
  return `01ARZ3NDEKTSV4RRFFQ69G5F${String(n).padStart(2, '0')}`;
}

function plannedSession(
  slot: PlannedSession['slot'],
  kind: string,
  id: string = planId(10),
  date = '2026-12-13',
): PlannedSession {
  return {
    id,
    weekNo: 1,
    day: 'sun',
    date,
    slot,
    kind,
    title: kind,
    plannedDistanceM: 10000,
    targets: [],
    strengthTemplate: slot === 'strength' ? 'A' : null,
    templateSessionId: null,
  };
}

function entriesFor(...sessions: PlannedSession[]): PlannedSessionEntry[] {
  const week: PlanWeek = {
    weekNo: 1,
    phase: 'build',
    startDate: '2026-12-07',
    plannedKm: 30,
    isRecovery: false,
    sessions: [],
  };
  return sessions.map((session) => ({ week, session }));
}

function strengthSessionFor(
  id: string,
  date: string,
  template: StrengthSession['template'],
  plannedSessionId: string | null,
): StrengthSession {
  return { ...ENVELOPE, id, date, template, plannedSessionId, exercises: [] };
}

function strengthReviewFor(
  id: string,
  date: string,
  template: StrengthSession['template'],
  plannedSessionId: string | null,
): StrengthReview {
  return {
    ...ENVELOPE,
    id,
    plannedSessionId,
    date,
    template,
    exercises: [],
    strengthFeel: 3,
    rpe: 6,
    challenges: [],
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    reviewedAt: '2026-12-14T08:00:00.000Z',
    lateByHours: 0,
  };
}

function followUpFor(
  id: string,
  strengthReviewId: string,
  legSoreness: NextDayFollowUp['legSoreness'],
  date = '2026-12-13',
): NextDayFollowUp {
  return { ...ENVELOPE, id, strengthReviewId, date, legSoreness };
}

function strengthContext(
  sessions: StrengthSession[],
  reviews: StrengthReview[],
  followUps: NextDayFollowUp[],
): EvaluateContext {
  return { strength: { sessions, reviews, followUps } } as unknown as EvaluateContext;
}

describe('rule-helpers', () => {
  it('parses now with Z or an offset using the written local date (no host timezone)', () => {
    expect(parseNow(contextWithNow('2026-12-14T08:00:00.000Z')).localDate).toBe('2026-12-14');
    const offset = parseNow(contextWithNow('2026-12-14T23:30:00+07:00'));
    expect(offset.localDate).toBe('2026-12-14');
    expect(offset.epochMs).toBeLessThan(
      parseNow(contextWithNow('2026-12-14T23:30:00.000Z')).epochMs,
    );
  });

  it('throws RangeError naming now for malformed or rolled-over instants', () => {
    expect(() => parseNow(contextWithNow('2026-02-30T08:00:00Z'))).toThrow(RangeError);
    expect(() => parseNow(contextWithNow('2026-12-14T08:00:00'))).toThrow(/now/);
    expect(() => parseNow(contextWithNow('2026-12-14 08:00:00Z'))).toThrow(/2026-12-14 08:00:00Z/);
  });

  it('does pure civil date math without rollover', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(daysBetween('2026-12-07', '2026-12-14')).toBe(7);
    expect(weekdayOf('2026-12-12')).toBe('sat');
    expect(weekdayOf('2026-12-13')).toBe('sun');
    expect(weekdayOf('2026-12-14')).toBe('mon');
    expect(tryLocalDateDayNumber('2026-02-30')).toBeNull();
    expect(tryLocalDateDayNumber('2024-02-29')).not.toBeNull();
  });

  it('computes pace and formats bounded plain values', () => {
    expect(activityPaceSecPerKm(activityAt(10000, 3000))).toBe(300);
    expect(activityPaceSecPerKm(activityAt(0, 3000))).toBeNull();
    expect(formatPace(300)).toBe('5:00/km');
    expect(formatDuration(3661)).toBe('1:01:01');
    expect(formatDuration(125)).toBe('2:05');
  });

  it('reads engine defaults into the frozen threshold object', () => {
    expect(Object.isFrozen(RULE_THRESHOLDS)).toBe(true);
    expect(RULE_THRESHOLDS.volumeJumpRatio).toBe(1.1);
    expect(RULE_THRESHOLDS.reduceVolumeDefaultPct).toBe(10);
    expect(RULE_THRESHOLDS.adjustPaceWeeks).toBe(2);
    expect(RULE_THRESHOLDS.sorenessWarnMin).toBe(2);
    expect(RULE_THRESHOLDS.staleFitnessDays).toBe(56);
  });

  it('classifies sessions kind-first, with the slot only for an unrecognised kind label', () => {
    // Strength first: the strength slot or a strength kind is never a run class.
    expect(classifySession(plannedSession('strength', 'strength'))).toBe('strength');
    expect(classifySession(plannedSession('quality', 'Strength'))).toBe('strength');

    // The built-in template's easy/strides run: `{ slot: 'quality', kind: 'easy' }` is easy.
    expect(classifySession(plannedSession('quality', 'easy'))).toBe('easy');
    expect(classifySession(plannedSession('quality', ' EASY '))).toBe('easy');

    for (const kind of [
      'quality',
      'tempo',
      'threshold',
      'interval',
      'repetition',
      'cruise',
      'strides',
      'race',
      'test',
      'time_trial',
      'Race pace',
    ]) {
      expect(classifySession(plannedSession('quality', kind)), kind).toBe('quality');
    }

    // Long.
    expect(classifySession(plannedSession('long', 'long'))).toBe('long');
    expect(classifySession(plannedSession('quality', 'Long run'))).toBe('long');

    // Unrecognised kind labels fall back to the slot (quality / long / strength).
    expect(classifySession(plannedSession('quality', 'fartlek-ish'))).toBe('quality');
    expect(classifySession(plannedSession('long', 'steady'))).toBe('long');
    expect(classifySession(plannedSession('strength', 'off day'))).toBe('strength');

    // The helpers that rules read agree with the classifier.
    expect(isQualitySession(plannedSession('quality', 'easy'))).toBe(false);
    expect(isQualitySession(plannedSession('quality', 'quality'))).toBe(true);
    expect(isQualitySession(plannedSession('quality', 'race'))).toBe(true);
    expect(isQualitySession(plannedSession('quality', 'test'))).toBe(true);
    expect(isQualitySession(plannedSession('quality', 'time_trial'))).toBe(true);
    expect(isLongSession(plannedSession('long', 'long'))).toBe(true);
    expect(isLongSession(plannedSession('long', 'easy'))).toBe(false);
    expect(isLongSession(plannedSession('quality', 'easy'))).toBe(false);
  });

  it('classifies activities from the matched session class, then the race/test note marker', () => {
    const easy = activityAt(10000, 3200);
    expect(classifyActivity(easy, entriesFor(plannedSession('quality', 'easy')))).toBe('easy');
    expect(classifyActivity(easy, entriesFor(plannedSession('quality', 'quality')))).toBe(
      'quality',
    );
    expect(classifyActivity(easy, entriesFor(plannedSession('quality', 'time_trial')))).toBe(
      'quality',
    );
    expect(classifyActivity(easy, entriesFor(plannedSession('long', 'long')))).toBe('long');

    // Unmatched: the activity note decides.
    expect(classifyActivity(easy, [])).toBe('easy');
    expect(classifyActivity(activityAt(10000, 3200, { note: 'Club race day' }), [])).toBe(
      'quality',
    );

    // A matched strength session is not a run class: it falls through to the note-marker path.
    const strength = plannedSession('strength', 'strength', planId(12));
    const strengthEntries = entriesFor(strength);
    expect(
      classifyActivity(activityAt(0, 0, { plannedSessionId: strength.id }), strengthEntries),
    ).toBe('easy');
    expect(
      classifyActivity(
        activityAt(0, 0, { plannedSessionId: strength.id, note: 'Time trial' }),
        strengthEntries,
      ),
    ).toBe('quality');
  });

  it('links strength follow-ups through the planned session id, then the date + template fallback', () => {
    // Link (a): the logged session and the review name the same planned strength session.
    const session = strengthSessionFor(planId(1), '2026-12-12', 'A', planId(30));
    const linked = strengthReviewFor(planId(60), '2026-12-12', 'A', planId(30));
    const otherPlanned = strengthReviewFor(planId(61), '2026-12-12', 'A', planId(31));
    const context = strengthContext(
      [session],
      [linked, otherPlanned],
      [followUpFor(planId(50), linked.id, 2), followUpFor(planId(51), otherPlanned.id, 0)],
    );
    expect(followUpsForStrengthSession(context, session).map((item) => item.id)).toEqual([
      planId(50),
    ]);

    // Link (b): a review with no planned id links by the same local date and template.
    const unreferenced = strengthSessionFor(planId(2), '2026-12-12', 'A', null);
    const sameDaySameTemplate = strengthReviewFor(planId(62), '2026-12-12', 'A', null);
    const sameDayOtherTemplate = strengthReviewFor(planId(63), '2026-12-12', 'B', null);
    const otherDaySameTemplate = strengthReviewFor(planId(64), '2026-12-11', 'A', null);
    const fallbackContext = strengthContext(
      [unreferenced],
      [sameDaySameTemplate, sameDayOtherTemplate, otherDaySameTemplate],
      [
        followUpFor(planId(52), sameDaySameTemplate.id, 1),
        followUpFor(planId(53), sameDayOtherTemplate.id, 1),
        followUpFor(planId(54), otherDaySameTemplate.id, 1),
      ],
    );
    expect(
      followUpsForStrengthSession(fallbackContext, unreferenced).map((item) => item.id),
    ).toEqual([planId(52)]);

    // Negative: a review carrying the logged session's own id never links.
    const withPlanned = strengthSessionFor(planId(3), '2026-12-12', 'A', planId(33));
    const wrongIdReview = strengthReviewFor(planId(65), '2026-12-12', 'A', withPlanned.id);
    const wrongIdContext = strengthContext(
      [withPlanned],
      [wrongIdReview],
      [followUpFor(planId(55), wrongIdReview.id, 1)],
    );
    expect(followUpsForStrengthSession(wrongIdContext, withPlanned)).toEqual([]);

    // A linked review with no follow-ups yet links to nothing.
    const noFollowUps = strengthContext([session], [linked], []);
    expect(followUpsForStrengthSession(noFollowUps, session)).toEqual([]);
  });
});
