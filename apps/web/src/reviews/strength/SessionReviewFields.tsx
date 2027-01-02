import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { useState, type ReactElement } from 'react';

import {
  FELT_STRENGTH_IDS,
  FELT_STRENGTH_VALUES,
  REVIEW_TRANSLATION_EN,
  STRENGTH_CHALLENGE_IDS,
  describeRpe,
  type StrengthChallengeId,
} from '@coach/shared';

import { NoteField } from '../components/NoteField';
import { PainBlock } from '../components/PainBlock';
import { ScaleRow } from '../components/ScaleRow';
import { CHALLENGE_LIMIT, NOTE_LIMIT, type RunReviewPainEntryForm } from '../run/runForm';
import { REVIEW_UI_EN, formatReviewUi } from '../translation';
import type { SessionReviewFormState } from './sessionForm';

export { buildStrengthReview, emptySessionReviewForm } from './sessionForm';
export type { SessionReviewFormState } from './sessionForm';

/**
 * The Review §3.3 after-session block of a strength session (REQ-F04-1, AC-F04-1).
 *
 * `strengthFeel` 1-5 (the run meter's face labels, starting empty), `rpe` 1-10, `energyBefore`
 * 1-5, the strength challenge chips capped at 4, the shared §2.2 pain block (label + up to three
 * entries; `painLevel` is derived, never typed here) and the note (max 200, control characters
 * stripped, rendered as text).
 *
 * Presentational: the parent owns the form state, the draft autosave and the save. Every option
 * label comes from the shared `REVIEW_TRANSLATION_EN`, every piece of chrome from `REVIEW_UI_EN`,
 * state is carried by `aria-pressed` plus text (never colour alone), and every control is a native
 * button/input/select with a 44 px target.
 */
export interface SessionReviewFieldsProps {
  readonly value: SessionReviewFormState;
  readonly onChange: (next: SessionReviewFormState) => void;
}

const STRENGTH_FEEL_OPTIONS = FELT_STRENGTH_VALUES.map((value, index) => ({
  value,
  label: REVIEW_TRANSLATION_EN.feltStrength[FELT_STRENGTH_IDS[index]],
}));

const RPE_OPTIONS = Array.from({ length: 10 }, (_unused, index) => index + 1).map((rpe) => {
  const descriptor = describeRpe(rpe);

  return {
    value: rpe,
    label: String(rpe),
    ...(descriptor === null
      ? {}
      : { description: REVIEW_TRANSLATION_EN.rpeDescriptors[descriptor] }),
  };
});

const ENERGY_OPTIONS = [1, 2, 3, 4, 5].map((energyBefore) => ({
  value: energyBefore,
  label: String(energyBefore),
}));

const CHALLENGE_OPTIONS = STRENGTH_CHALLENGE_IDS.map((challenge) => ({
  id: challenge,
  label: REVIEW_TRANSLATION_EN.strengthChallenges[challenge],
}));

export function SessionReviewFields({ value, onChange }: SessionReviewFieldsProps): ReactElement {
  const [refused, setRefused] = useState(false);

  function change(patch: Partial<SessionReviewFormState>): void {
    onChange({ ...value, ...patch });
  }

  function toggleChallenge(id: StrengthChallengeId): void {
    if (value.challenges.includes(id)) {
      setRefused(false);
      change({ challenges: value.challenges.filter((candidate) => candidate !== id) });
      return;
    }

    if (value.challenges.length >= CHALLENGE_LIMIT) {
      setRefused(true);
      return;
    }

    setRefused(false);
    change({ challenges: [...value.challenges, id] });
  }

  return (
    <Card asChild>
      <section
        aria-label={REVIEW_UI_EN.afterSession.heading}
        className="flex flex-col gap-4 p-4 text-[var(--foreground)]"
      >
        <h2 className="text-lg font-semibold">{REVIEW_UI_EN.afterSession.heading}</h2>

        <ScaleRow
          legend={REVIEW_UI_EN.afterSession.strengthFeelLegend}
          options={STRENGTH_FEEL_OPTIONS}
          value={value.strengthFeel}
          onChange={(strengthFeel: number) => {
            change({ strengthFeel });
          }}
        />

        <ScaleRow
          legend={REVIEW_UI_EN.afterSession.rpeLegend}
          hint={REVIEW_UI_EN.afterSession.rpeHint}
          options={RPE_OPTIONS}
          value={value.rpe}
          onChange={(rpe: number) => {
            change({ rpe });
          }}
        />

        <ScaleRow
          legend={REVIEW_UI_EN.afterSession.energyBeforeLegend}
          options={ENERGY_OPTIONS}
          value={value.energyBefore}
          onChange={(energyBefore: number) => {
            change({ energyBefore });
          }}
        />

        <fieldset className="flex flex-col gap-2">
          <legend className="text-base font-medium text-[var(--foreground)]">
            {REVIEW_UI_EN.afterSession.challengesLegend}
          </legend>
          <div className="flex flex-wrap gap-2">
            {CHALLENGE_OPTIONS.map((option) => {
              const selected = value.challenges.includes(option.id);
              const atLimit = value.challenges.length >= CHALLENGE_LIMIT;

              return (
                <Button
                  key={option.id}
                  type="button"
                  aria-pressed={selected}
                  aria-disabled={!selected && atLimit}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-[var(--input)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] min-h-11 px-3 py-2 text-base aria-pressed:border-[var(--primary-strong)] aria-pressed:font-semibold"
                  onClick={() => {
                    toggleChallenge(option.id);
                  }}
                >
                  {option.label}
                </Button>
              );
            })}
          </div>
          <p aria-live="polite" className="text-sm text-[var(--muted-foreground)]">
            {refused
              ? formatReviewUi(REVIEW_UI_EN.afterSession.challengesLimit, {
                  max: String(CHALLENGE_LIMIT),
                })
              : ''}
          </p>
        </fieldset>

        <PainBlock
          value={{ painLabel: value.painLabel, pain: value.pain }}
          onChange={(next: {
            readonly painLabel: SessionReviewFormState['painLabel'];
            readonly pain: readonly RunReviewPainEntryForm[];
          }) => {
            change({ painLabel: next.painLabel, pain: next.pain });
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
    </Card>
  );
}
