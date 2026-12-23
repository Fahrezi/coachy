import { REVIEW_TRANSLATION_EN } from '@coach/shared';
import type { PainLabel } from '@coach/shared';

import { ENGINE_CONFIG } from '../config';
import { collectReadinessReviews, REVIEW_SERIES_THRESHOLDS } from '../readiness';
import type { ReadinessReview } from '../readiness';
import type { Rule } from '../types';
import {
  classifySession,
  compareStrings,
  daysBetween,
  emptyResult,
  finalizeResult,
  localDateDayNumber,
  makeAdvice,
  makeDraft,
  nextFutureWeekNo,
  parseNow,
  plannedSessionEntries,
  RULE_THRESHOLDS,
} from './rule-helpers';

interface AreaPoint {
  readonly reviewId: string;
  readonly date: string;
  readonly day: number;
  readonly severity: number;
  readonly level: PainLabel;
  readonly plannedSessionId: string | null;
  readonly activityId: string | null;
}

/** Per body area, the latest severity reported by each review, in session-date order. */
function painSeriesByArea(reviews: readonly ReadinessReview[]): Map<string, AreaPoint[]> {
  const perArea = new Map<string, Map<string, AreaPoint>>();
  for (const review of reviews) {
    for (const entry of review.painEntries) {
      let perReview = perArea.get(entry.area);
      if (perReview === undefined) {
        perReview = new Map<string, AreaPoint>();
        perArea.set(entry.area, perReview);
      }
      const existing = perReview.get(review.id);
      if (existing !== undefined && existing.severity >= entry.severity) {
        continue;
      }
      perReview.set(review.id, {
        reviewId: review.id,
        date: review.date,
        day: review.day,
        severity: entry.severity,
        level: review.painLevel,
        plannedSessionId: review.plannedSessionId,
        activityId: review.activityId,
      });
    }
  }

  const series = new Map<string, AreaPoint[]>();
  for (const [area, perReview] of perArea) {
    series.set(
      area,
      [...perReview.values()].sort(
        (left, right) => left.day - right.day || compareStrings(left.reviewId, right.reviewId),
      ),
    );
  }
  return series;
}

function latestPoint(points: readonly AreaPoint[]): AreaPoint {
  return points[points.length - 1];
}

/** Areas reported in two or more reviews within `sameAreaDays` local days of each other. */
function repeatedAreas(series: Map<string, AreaPoint[]>): string[] {
  const window = ENGINE_CONFIG.review.pain.sameAreaDays;
  const repeated: string[] = [];
  for (const [area, points] of series) {
    const hit = points.some(
      (point, index) => index > 0 && daysBetween(points[index - 1].date, point.date) <= window,
    );
    if (hit) {
      repeated.push(area);
    }
  }
  return repeated.sort(compareStrings);
}

/** Areas whose severity strictly rises across 3 consecutive reviews. */
function risingAreas(series: Map<string, AreaPoint[]>): string[] {
  const needed = REVIEW_SERIES_THRESHOLDS.severityRiseReviews;
  const rising: string[] = [];
  for (const [area, points] of series) {
    for (let index = needed - 1; index < points.length; index += 1) {
      let increasing = true;
      for (let step = index - needed + 2; step <= index; step += 1) {
        if (points[step].severity <= points[step - 1].severity) {
          increasing = false;
          break;
        }
      }
      if (increasing) {
        rising.push(area);
        break;
      }
    }
  }
  return rising.sort(compareStrings);
}

function areaLabels(areas: readonly string[]): string {
  return areas
    .map(
      (area) =>
        REVIEW_TRANSLATION_EN.bodyAreas[area as keyof typeof REVIEW_TRANSLATION_EN.bodyAreas] ??
        area,
    )
    .join(', ');
}

/**
 * R15 pain_escalation: a derived pain review alerts (rest, a qualified professional and a
 * reduction for the next session); a niggle-level area — reported in 2 or more reviews within
 * 14 days, or with severity rising across 3 consecutive reviews — only warns.
 */
export const R15: Rule = {
  id: 'R15',
  code: 'pain_escalation',
  why: 'Pain that repeats or worsens in the same area is the clearest warning sign of injury; resting now protects the rest of the plan.',
  evaluate(context) {
    const { localDate: nowDate } = parseNow(context);
    const reviews = collectReadinessReviews(context, nowDate);
    const series = painSeriesByArea(reviews);

    const painReviews = reviews.filter((review) => review.painLevel === 'pain');
    const rising = risingAreas(series);
    const repeated = repeatedAreas(series);

    const warnAreas = [...new Set([...repeated, ...rising])].sort(compareStrings);
    if (painReviews.length === 0) {
      if (warnAreas.length === 0) {
        return emptyResult();
      }
      const events = warnAreas.map((area) => latestPoint(series.get(area) ?? []));
      const latestWarn = events.sort(
        (left, right) => left.day - right.day || compareStrings(left.reviewId, right.reviewId),
      )[events.length - 1];
      const detail =
        rising.length > 0
          ? `A niggle in the same area (${areaLabels(warnAreas)}) has worsened across ${REVIEW_SERIES_THRESHOLDS.severityRiseReviews} consecutive reviews.`
          : `A niggle in the same area (${areaLabels(warnAreas)}) was reported on several recent reviews.`;
      const advice = makeAdvice(
        R15,
        'warn',
        `${detail} Keep the next sessions easy and watch whether it settles.`,
        latestWarn.date,
        latestWarn.plannedSessionId,
        latestWarn.activityId,
      );
      return finalizeResult([advice], []);
    }

    const alertEvents: AreaPoint[] = painReviews.map((review) => ({
      reviewId: review.id,
      date: review.date,
      day: review.day,
      severity: 0,
      level: review.painLevel,
      plannedSessionId: review.plannedSessionId,
      activityId: review.activityId,
    }));
    const latestAlert = alertEvents.sort(
      (left, right) => left.day - right.day || compareStrings(left.reviewId, right.reviewId),
    )[alertEvents.length - 1];

    const advice = makeAdvice(
      R15,
      'alert',
      `Pain was recorded on ${latestAlert.date}. Rest and avoid volume or intensity increases for ${RULE_THRESHOLDS.recentWindowDays} days; see a qualified professional if it persists or repeats.`,
      latestAlert.date,
      latestAlert.plannedSessionId,
      latestAlert.activityId,
    );

    const nextSession = plannedSessionEntries(context)
      .filter(
        ({ session }) => session.slot !== 'strength' && daysBetween(nowDate, session.date) > 0,
      )
      .sort(
        (left, right) =>
          localDateDayNumber(left.session.date, 'session.date') -
            localDateDayNumber(right.session.date, 'session.date') ||
          compareStrings(left.session.id, right.session.id),
      )[0];

    const swap =
      nextSession !== undefined && classifySession(nextSession.session) === 'quality'
        ? makeDraft(
            R15,
            'swap_quality_for_easy',
            { sessionId: nextSession.session.id },
            'Pain is present; make the next quality session an easy run instead.',
            nextSession.week.weekNo,
            nextSession.session.id,
          )
        : makeDraft(
            R15,
            'reduce_volume',
            { pct: RULE_THRESHOLDS.reduceVolumeDefaultPct },
            `Pain is present; reduce the next week's volume by ${RULE_THRESHOLDS.reduceVolumeDefaultPct}%.`,
            nextFutureWeekNo(context, nowDate),
          );

    return finalizeResult([advice], [swap]);
  },
};
