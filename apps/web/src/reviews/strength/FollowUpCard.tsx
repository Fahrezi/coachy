import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { useEffect, useState, type ReactElement } from 'react';

import {
  LEG_SORENESS_VALUES,
  NEXT_DAY_AREAS,
  REVIEW_TRANSLATION_EN,
  type NextDayArea,
  type StrengthReview,
} from '@coach/shared';

import { ScaleRow } from '../components/ScaleRow';
import { useOptionalReviewServices, type ReviewServices } from '../services';
import { REVIEW_UI_EN, formatReviewUi } from '../translation';
import { buildNextDayFollowUp, deriveDueFollowUps, type DueFollowUp } from './followUp';

/**
 * The next-morning follow-up card (Review §3.4, REQ-F04-3, REQ-F04-4, AC-F04-3/4).
 *
 * "How do your legs feel today?" with `legSoreness` 0-3 (numbers plus their shared words) and the
 * optional area chips (`quads`, `hamstrings`, `glutes`, `calves`, `other`). Save writes one
 * `NextDayFollowUp` through the injected store; Dismiss writes nothing. The card renders nothing
 * when nothing is due (or while reading, or when the read fails — the Home card owns that line).
 *
 * The clock, zone and store arrive through the `services` prop or the provider; the component
 * never builds one, never calls the network and never logs. The oldest due review is shown first.
 */
export interface FollowUpCardProps {
  /** Injected services; the `ReviewServicesProvider` value is used when the prop is omitted. */
  readonly services?: ReviewServices;
  /** Called after a follow-up is stored (the page may re-read its data). */
  readonly onSaved?: () => void | Promise<void>;
}

const SORENESS_OPTIONS = LEG_SORENESS_VALUES.map((legSoreness) => ({
  value: legSoreness,
  label: String(legSoreness),
  description: REVIEW_TRANSLATION_EN.legSoreness[`${legSoreness}` as '0' | '1' | '2' | '3'],
}));

const AREA_OPTIONS = NEXT_DAY_AREAS.map((area) => ({
  id: area,
  label: REVIEW_TRANSLATION_EN.nextDayAreas[area],
}));

const BUTTON_CLASS =
  'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-[var(--input)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] min-h-11 px-3 py-2 text-base';

type LoadState =
  | { readonly status: 'reading' }
  | { readonly status: 'unavailable' }
  | {
      readonly status: 'ready';
      readonly due: readonly DueFollowUp[];
      readonly reviews: readonly StrengthReview[];
    };

type SaveError = 'schema' | 'store';

export function FollowUpCard({ services, onSaved }: FollowUpCardProps = {}): ReactElement | null {
  const provided = useOptionalReviewServices();
  const resolved = services ?? provided;

  if (resolved === null) {
    throw new Error(
      'FollowUpCard needs ReviewServices: pass the `services` prop or render it inside a ReviewServicesProvider',
    );
  }

  return <FollowUpContent services={resolved} onSaved={onSaved} />;
}

function FollowUpContent({
  services,
  onSaved,
}: {
  readonly services: ReviewServices;
  readonly onSaved?: () => void | Promise<void>;
}): ReactElement | null {
  const { store, now, timeZone } = services;
  const [state, setState] = useState<LoadState>({ status: 'reading' });
  const [dismissed, setDismissed] = useState<readonly string[]>([]);
  const [legSoreness, setLegSoreness] = useState<number | null>(null);
  const [areas, setAreas] = useState<readonly NextDayArea[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<SaveError | null>(null);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const [reviews, followUps] = await Promise.all([
          store.listStrengthReviews(),
          store.listFollowUps(),
        ]);
        const due = deriveDueFollowUps({
          strengthReviews: reviews,
          followUps,
          now: now(),
          timeZone,
        });

        if (!cancelled) {
          setState({ status: 'ready', due, reviews });
        }
      } catch {
        // A read failure says nothing here: the Home card already carries one honest line, and
        // the storage error is never echoed or logged.
        if (!cancelled) {
          setState({ status: 'unavailable' });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [store, timeZone]);

  if (state.status !== 'ready') {
    return null;
  }

  const current = state.due.find((entry) => !dismissed.includes(entry.strengthReviewId)) ?? null;

  if (current === null) {
    return null;
  }

  const currentReviewId = current.strengthReviewId;
  const review = state.reviews.find((candidate) => candidate.id === currentReviewId);

  async function save(): Promise<void> {
    if (saving || review === undefined) {
      setError('schema');
      return;
    }

    setSaving(true);
    setError(null);

    const result = buildNextDayFollowUp({
      review,
      legSoreness,
      areas,
      now: now(),
      timeZone,
    });

    if (result.followUp === null) {
      setError('schema');
      setSaving(false);
      return;
    }

    try {
      await store.saveFollowUp(result.followUp);
    } catch {
      setError('store');
      setSaving(false);
      return;
    }

    setSaving(false);
    setState((previous) =>
      previous.status === 'ready'
        ? {
            ...previous,
            due: previous.due.filter((entry) => entry.strengthReviewId !== currentReviewId),
          }
        : previous,
    );
    setLegSoreness(null);
    setAreas([]);

    if (onSaved !== undefined) {
      try {
        await onSaved();
      } catch {
        // The follow-up is stored; a caller refresh failure is not a save failure.
      }
    }
  }

  function dismiss(): void {
    setDismissed((previous) => [...previous, currentReviewId]);
  }

  function toggleArea(area: NextDayArea): void {
    setError(null);
    setAreas((previous) =>
      previous.includes(area)
        ? previous.filter((candidate) => candidate !== area)
        : [...previous, area],
    );
  }

  const errorText =
    error === null
      ? null
      : error === 'schema'
        ? REVIEW_UI_EN.followUp.errorSchema
        : REVIEW_UI_EN.followUp.errorStore;

  return (
    <Card asChild>
      <section
        aria-label={REVIEW_UI_EN.followUp.question}
        className="flex flex-col gap-3 p-4 text-[var(--foreground)]"
      >
        <h2 className="text-lg font-semibold">{REVIEW_UI_EN.followUp.question}</h2>
        <p className="text-sm text-[var(--muted-foreground)]">
          {formatReviewUi(REVIEW_UI_EN.followUp.sessionDate, { date: current.sessionDate })}
        </p>

        <ScaleRow
          legend={REVIEW_UI_EN.followUp.sorenessLegend}
          options={SORENESS_OPTIONS}
          value={legSoreness}
          onChange={(value: number) => {
            setLegSoreness(value);
            setError(null);
          }}
        />

        <fieldset className="flex flex-col gap-2">
          <legend className="text-base font-medium text-[var(--foreground)]">
            {REVIEW_UI_EN.followUp.areasLegend}
          </legend>
          <div className="flex flex-wrap gap-2">
            {AREA_OPTIONS.map((option) => {
              const selected = areas.includes(option.id);

              return (
                <Button
                  key={option.id}
                  type="button"
                  aria-pressed={selected}
                  className={BUTTON_CLASS}
                  onClick={() => {
                    toggleArea(option.id);
                  }}
                >
                  {option.label}
                </Button>
              );
            })}
          </div>
        </fieldset>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={saving || legSoreness === null}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-transparent bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] min-h-11 px-4 py-2 text-base font-semibold"
            onClick={() => {
              void save();
            }}
          >
            {saving ? REVIEW_UI_EN.followUp.saving : REVIEW_UI_EN.followUp.save}
          </Button>
          <Button type="button" disabled={saving} className={BUTTON_CLASS} onClick={dismiss}>
            {REVIEW_UI_EN.followUp.dismiss}
          </Button>
        </div>

        {errorText === null ? null : (
          <p role="alert" className="text-base text-[var(--danger)]">
            {errorText}
          </p>
        )}
      </section>
    </Card>
  );
}
