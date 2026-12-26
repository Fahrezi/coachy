import type { ReactElement } from 'react';

import {
  CHALLENGE_IDS,
  COMPLETION_REASONS,
  COMPLETION_VALUES,
  LEG_SORENESS_VALUES,
  REVIEW_TRANSLATION_EN,
  TANK_VALUES,
  type ChallengeId,
  type CompletionReason,
  type CompletionValue,
  type TankValue,
} from '@coach/shared';

import { ChipGroup } from '../components/ChipGroup';
import { NoteField } from '../components/NoteField';
import { PainBlock } from '../components/PainBlock';
import { ScaleRow } from '../components/ScaleRow';
import { REVIEW_UI_EN, formatReviewUi } from '../translation';
import {
  CHALLENGE_LIMIT,
  NOTE_LIMIT,
  type RunReviewFormState,
  type RunReviewPainEntryForm,
} from './runForm';

/**
 * The "Add details" layer of the run review (Review §2.1/§2.2/§2.3, REQ-F02-3).
 *
 * Completion and its reason, the shared pain block, leg soreness 0-3, the challenge chips capped
 * at 4, the tank answer, sleep quality and the note. It is presentational: the parent owns the
 * form state and the save gate, this layer only renders the answered state and reports changes.
 *
 * `completionReason` is shown only when the completion is not `as_planned` (it is required then,
 * and the schema enforces the same rule). Option labels come from `REVIEW_TRANSLATION_EN`,
 * chrome from `REVIEW_UI_EN`; every value is a translated string or a number plus its descriptor,
 * so nothing has to be read from a colour.
 */
export interface RunReviewDetailsProps {
  readonly value: RunReviewFormState;
  readonly onChange: (next: RunReviewFormState) => void;
}

const COMPLETION_OPTIONS = COMPLETION_VALUES.map((completion) => ({
  value: completion,
  label: REVIEW_TRANSLATION_EN.completionValues[completion],
}));

const COMPLETION_REASON_OPTIONS = COMPLETION_REASONS.map((reason) => ({
  value: reason,
  label: REVIEW_TRANSLATION_EN.completionReasons[reason],
}));

const LEG_SORENESS_OPTIONS = LEG_SORENESS_VALUES.map((legSoreness) => ({
  value: legSoreness,
  label: String(legSoreness),
  description: REVIEW_TRANSLATION_EN.legSoreness[`${legSoreness}` as '0' | '1' | '2' | '3'],
}));

const CHALLENGE_OPTIONS = CHALLENGE_IDS.map((challenge) => ({
  id: challenge,
  label: REVIEW_TRANSLATION_EN.challenges[challenge].label,
}));

const TANK_OPTIONS = TANK_VALUES.map((tank) => ({
  value: tank,
  label: REVIEW_TRANSLATION_EN.tank[tank],
}));

const SLEEP_OPTIONS = (['1', '2', '3', '4', '5'] as const).map((sleepQuality) => ({
  value: Number.parseInt(sleepQuality, 10),
  label: sleepQuality,
  description: REVIEW_UI_EN.runReview.sleepQuality[sleepQuality],
}));

export function RunReviewDetails({ value, onChange }: RunReviewDetailsProps): ReactElement {
  const needsReason = value.completion !== null && value.completion !== 'as_planned';

  function change(patch: Partial<RunReviewFormState>): void {
    onChange({ ...value, ...patch });
  }

  return (
    <section
      aria-label={REVIEW_UI_EN.runReview.detailsHeading}
      className="text-[var(--foreground)] flex flex-col gap-4"
    >
      <ScaleRow
        legend={REVIEW_UI_EN.runReview.completionLegend}
        options={COMPLETION_OPTIONS}
        value={value.completion}
        onChange={(completion: CompletionValue) => {
          change({
            completion,
            completionReason: completion === 'as_planned' ? null : value.completionReason,
          });
        }}
      />

      {needsReason ? (
        <ScaleRow
          legend={REVIEW_UI_EN.runReview.completionReasonLegend}
          options={COMPLETION_REASON_OPTIONS}
          value={value.completionReason}
          onChange={(completionReason: CompletionReason) => {
            change({ completionReason });
          }}
        />
      ) : null}

      <PainBlock
        value={{ painLabel: value.painLabel, pain: value.pain }}
        onChange={(next: {
          readonly painLabel: RunReviewFormState['painLabel'];
          readonly pain: readonly RunReviewPainEntryForm[];
        }) => {
          change({ painLabel: next.painLabel, pain: next.pain });
        }}
      />

      <ScaleRow
        legend={REVIEW_UI_EN.runReview.legSorenessLegend}
        options={LEG_SORENESS_OPTIONS}
        value={value.legSoreness}
        onChange={(legSoreness: number) => {
          change({ legSoreness });
        }}
      />

      <ChipGroup
        legend={REVIEW_UI_EN.runReview.challengesLegend}
        options={CHALLENGE_OPTIONS}
        selected={value.challenges}
        max={CHALLENGE_LIMIT}
        limitMessage={formatReviewUi(REVIEW_UI_EN.runReview.challengesLimit, {
          max: String(CHALLENGE_LIMIT),
        })}
        onChange={(challenges: readonly ChallengeId[]) => {
          change({ challenges });
        }}
      />

      <ScaleRow
        legend={REVIEW_UI_EN.runReview.tankLegend}
        options={TANK_OPTIONS}
        value={value.tank}
        onChange={(tank: TankValue) => {
          change({ tank });
        }}
      />

      <ScaleRow
        legend={REVIEW_UI_EN.runReview.sleepQualityLegend}
        options={SLEEP_OPTIONS}
        value={value.sleepQuality}
        onChange={(sleepQuality: number) => {
          change({ sleepQuality });
        }}
      />

      <NoteField
        value={value.note}
        max={NOTE_LIMIT}
        onChange={(note: string) => {
          change({ note });
        }}
      />
    </section>
  );
}
