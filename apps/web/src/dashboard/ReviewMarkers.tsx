import type { ReactElement } from 'react';

import {
  FELT_STRENGTH_IDS,
  FELT_STRENGTH_VALUES,
  REVIEW_TRANSLATION_EN,
  type RunReview,
  type StrengthReview,
} from '@coach/shared';

import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';

/**
 * The 7E review markers on Plan rows, the session detail and the Activity link (REQ-F04-7).
 *
 * Every value is rendered as text: `feltStrength` with its word, the RPE number, a pain marker
 * (severity plus area text) only when the derived `painLevel` is `niggle` or `pain`, and up to
 * four challenge chips with their translated labels. A session without a review renders nothing
 * at all — never a zero and never an empty chip row.
 */
const TEXT = UI_TRANSLATION_EN;

/** The English word of a felt-strength value 1-5, or `null` for anything else. */
export function feltStrengthWord(value: number): string | null {
  const index = FELT_STRENGTH_VALUES.indexOf(value as (typeof FELT_STRENGTH_VALUES)[number]);

  if (index < 0) {
    return null;
  }

  const id = FELT_STRENGTH_IDS[index];

  return id === undefined ? null : REVIEW_TRANSLATION_EN.feltStrength[id];
}

/** The English labels of run challenge ids, in review order. */
export function runChallengeLabels(ids: readonly string[]): readonly string[] {
  return ids.map((id) => {
    const entry = (
      REVIEW_TRANSLATION_EN.challenges as Record<string, { label: string } | undefined>
    )[id];

    return entry?.label ?? id;
  });
}

/** The English labels of strength challenge ids, in review order. */
export function strengthChallengeLabels(ids: readonly string[]): readonly string[] {
  return ids.map((id) => {
    const label = (REVIEW_TRANSLATION_EN.strengthChallenges as Record<string, string | undefined>)[
      id
    ];

    return label ?? id;
  });
}

export interface ReviewMarkerFields {
  readonly feltStrength: number | null;
  readonly rpe: number | null;
  readonly painLevel: 'none' | 'niggle' | 'pain';
  readonly pain: readonly {
    readonly area: string;
    readonly side: string;
    readonly severity: number;
  }[];
  readonly challengeLabels: readonly string[];
}

/** The marker fields of a run review, or `null` for a missing or deleted review. */
export function runReviewMarkerFields(
  review: RunReview | null | undefined,
): ReviewMarkerFields | null {
  if (review === null || review === undefined || review.deletedAt !== null) {
    return null;
  }

  return {
    feltStrength: review.feltStrength,
    rpe: review.rpe,
    painLevel: review.painLevel,
    pain: review.pain.map((entry) => ({
      area: entry.area,
      side: entry.side,
      severity: entry.severity,
    })),
    challengeLabels: runChallengeLabels(review.challenges),
  };
}

/** The marker fields of a strength review, or `null` for a missing or deleted review. */
export function strengthReviewMarkerFields(
  review: StrengthReview | null | undefined,
): ReviewMarkerFields | null {
  if (review === null || review === undefined || review.deletedAt !== null) {
    return null;
  }

  return {
    feltStrength: review.strengthFeel,
    rpe: review.rpe,
    painLevel: review.painLevel,
    pain: review.pain.map((entry) => ({
      area: entry.area,
      side: entry.side,
      severity: entry.severity,
    })),
    challengeLabels: strengthChallengeLabels(review.challenges),
  };
}

/** The highest-severity pain entry (the first on a tie), or `null` when there is none. */
export function worstPainEntry(
  pain: ReviewMarkerFields['pain'],
): ReviewMarkerFields['pain'][number] | null {
  return pain.reduce<ReviewMarkerFields['pain'][number] | null>((worst, entry) => {
    if (worst === null || entry.severity > worst.severity) {
      return entry;
    }

    return worst;
  }, null);
}

function areaLabel(area: string): string {
  return (REVIEW_TRANSLATION_EN.bodyAreas as Record<string, string | undefined>)[area] ?? area;
}

function sideLabel(side: string): string {
  return (REVIEW_TRANSLATION_EN.painSides as Record<string, string | undefined>)[side] ?? side;
}

function levelLabel(level: string): string {
  return (REVIEW_TRANSLATION_EN.painLabels as Record<string, string | undefined>)[level] ?? level;
}

export interface ReviewMarkersProps {
  readonly fields: ReviewMarkerFields | null;
}

export function ReviewMarkers({ fields }: ReviewMarkersProps): ReactElement | null {
  if (fields === null) {
    return null;
  }

  const word = fields.feltStrength === null ? null : feltStrengthWord(fields.feltStrength);
  const worst = fields.painLevel === 'none' ? null : worstPainEntry(fields.pain);
  const chips = fields.challengeLabels.slice(0, 4);

  if (word === null && fields.rpe === null && worst === null && chips.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-1 text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
      {word === null || fields.feltStrength === null ? null : (
        <p>
          {formatUiText(TEXT.reviewMarkers.feltStrength, {
            word,
            value: String(fields.feltStrength),
          })}
        </p>
      )}
      {fields.rpe === null ? null : (
        <p>{formatUiText(TEXT.reviewMarkers.rpe, { value: String(fields.rpe) })}</p>
      )}
      {worst === null ? null : (
        <p>
          {formatUiText(TEXT.reviewMarkers.pain, {
            level: levelLabel(fields.painLevel),
            area: areaLabel(worst.area),
            side: sideLabel(worst.side),
            severity: String(worst.severity),
          })}
        </p>
      )}
      {worst !== null && fields.pain.length > 1 ? (
        <p>{formatUiText(TEXT.reviewMarkers.painMore, { count: String(fields.pain.length) })}</p>
      ) : null}
      {chips.length === 0 ? null : (
        <div className="flex flex-wrap items-center gap-1">
          <span>{TEXT.reviewMarkers.challengesLabel}</span>
          {chips.map((label, index) => (
            <span
              key={`${label}-${String(index)}`}
              className="rounded-full border border-[var(--border)] bg-[var(--card)] px-2 py-0.5"
            >
              {label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
