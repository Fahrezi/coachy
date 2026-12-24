import { useEffect, useState, type ReactElement } from 'react';

import {
  CHALLENGE_IDS,
  REVIEW_TRANSLATION_EN,
  toLocalDate,
  weeklyReviewSchema,
  type ChallengeId,
  type WeeklyReview,
} from '@coach/shared';

import type { AppServices } from '../app/services';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';
import { ScaleRow } from './components/ScaleRow';
import { isoWeekNumber, saveWeeklyReview, weeklyReviewDue } from './weeklyReview';

/**
 * The optional Sunday weekly review card on Home (REQ-F04-8).
 *
 * It appears only when the local date (from `AppServices.now()` + `timeZone`) is a Sunday and no
 * live `WeeklyReview` exists for that ISO week. It asks energy 1-5 and motivation 1-5 (required),
 * optional sleep 1-5, optional stress 1-5, an optional top challenge and an optional note (max
 * 200 characters). **Save** writes one validated `WeeklyReview` through the adapter; **Dismiss**
 * is optional, writes nothing and hides the card for that week. Every label comes from the
 * translation file and nothing here logs or builds a service.
 */
const TEXT = UI_TRANSLATION_EN;
const NOTE_MAX = 200;

const SCALE_OPTIONS = [1, 2, 3, 4, 5].map((value) => ({
  value,
  label: String(value),
}));

const OPTIONAL_OPTIONS = [0, 1, 2, 3, 4, 5].map((value) => ({
  value,
  label: value === 0 ? TEXT.weeklyReview.skipOption : String(value),
}));

const CHALLENGE_OPTIONS = CHALLENGE_IDS.map((id) => ({
  id,
  label: REVIEW_TRANSLATION_EN.challenges[id].label,
}));

type LoadState =
  | { readonly status: 'reading' }
  | { readonly status: 'unavailable' }
  | { readonly status: 'ready'; readonly existing: readonly WeeklyReview[] };

type SaveError = 'required' | 'schema' | 'store';

export interface WeeklyReviewCardProps {
  readonly services: AppServices;
}

export function WeeklyReviewCard({ services }: WeeklyReviewCardProps): ReactElement | null {
  const [load, setLoad] = useState<LoadState>({ status: 'reading' });
  const [dismissed, setDismissed] = useState(false);
  const [energy, setEnergy] = useState<number | null>(null);
  const [motivation, setMotivation] = useState<number | null>(null);
  const [sleep, setSleep] = useState(0);
  const [stress, setStress] = useState(0);
  const [topChallenge, setTopChallenge] = useState<string>('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<SaveError | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoad({ status: 'reading' });

    void (async () => {
      try {
        const rows = await services.adapter.list('weeklyReviews');
        const existing: WeeklyReview[] = [];

        for (const row of rows) {
          const parsed = weeklyReviewSchema.safeParse(row);

          if (parsed.success) {
            existing.push(parsed.data);
          }
        }

        if (!cancelled) {
          setLoad({ status: 'ready', existing });
        }
      } catch {
        if (!cancelled) {
          setLoad({ status: 'unavailable' });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [services]);

  if (load.status !== 'ready' || dismissed) {
    return null;
  }

  let localDate: string;
  try {
    localDate = toLocalDate(services.now(), services.timeZone);
  } catch {
    return null;
  }

  if (!weeklyReviewDue(localDate, load.existing)) {
    return null;
  }

  const weekNo = isoWeekNumber(localDate);

  async function save(): Promise<void> {
    if (saving) {
      return;
    }

    if (energy === null || motivation === null) {
      setError('required');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await saveWeeklyReview(services, {
        weekNo,
        energy,
        motivation,
        ...(sleep > 0 ? { sleepAvg: sleep } : {}),
        ...(stress > 0 ? { stress } : {}),
        ...(topChallenge === '' ? {} : { topChallenge: topChallenge as ChallengeId }),
        ...(note.trim() === '' ? {} : { note }),
      });
      setSaved(true);
    } catch (caught) {
      const name = caught instanceof Error ? caught.name : '';
      setError(name === 'ZodError' ? 'schema' : 'store');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section
      data-week={weekNo}
      className="flex flex-col gap-3 rounded border border-slate-200 bg-white p-3 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
    >
      <h2 className="text-lg font-semibold">{TEXT.weeklyReview.heading}</h2>
      <p className="text-sm text-slate-700 dark:text-slate-300">{TEXT.weeklyReview.intro}</p>

      {saved ? (
        <p role="status" className="text-base text-slate-700 dark:text-slate-300">
          {TEXT.weeklyReview.saved}
        </p>
      ) : (
        <>
          <ScaleRow
            legend={TEXT.weeklyReview.energyLegend}
            options={SCALE_OPTIONS}
            value={energy}
            onChange={(value) => {
              setEnergy(value);
              setError(null);
            }}
          />
          <ScaleRow
            legend={TEXT.weeklyReview.motivationLegend}
            options={SCALE_OPTIONS}
            value={motivation}
            onChange={(value) => {
              setMotivation(value);
              setError(null);
            }}
          />
          <ScaleRow
            legend={TEXT.weeklyReview.sleepLegend}
            options={OPTIONAL_OPTIONS}
            value={sleep}
            onChange={setSleep}
          />
          <ScaleRow
            legend={TEXT.weeklyReview.stressLegend}
            options={OPTIONAL_OPTIONS}
            value={stress}
            onChange={setStress}
          />

          <div className="flex flex-col gap-1">
            <label htmlFor="weekly-top-challenge" className="text-base font-medium">
              {TEXT.weeklyReview.topChallengeLegend}
            </label>
            <select
              id="weekly-top-challenge"
              value={topChallenge}
              className="min-h-11 w-full rounded border border-slate-300 bg-white px-2 text-base text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              onChange={(event) => {
                setTopChallenge(event.target.value);
              }}
            >
              <option value="">{TEXT.weeklyReview.topChallengeNone}</option>
              {CHALLENGE_OPTIONS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="weekly-note" className="text-base font-medium">
              {TEXT.weeklyReview.noteLabel}
            </label>
            <textarea
              id="weekly-note"
              value={note}
              rows={3}
              maxLength={NOTE_MAX}
              aria-describedby="weekly-note-hint"
              className="min-h-11 w-full rounded border border-slate-300 bg-white p-2 text-base text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
              onChange={(event) => {
                setNote(event.target.value.slice(0, NOTE_MAX));
              }}
            />
            <p id="weekly-note-hint" className="text-sm text-slate-700 dark:text-slate-300">
              {formatUiText(TEXT.weeklyReview.noteHint, { max: String(NOTE_MAX) })}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={saving}
              className="flex min-h-11 items-center rounded border border-slate-900 bg-slate-900 px-4 text-base font-semibold text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900"
              onClick={() => {
                void save();
              }}
            >
              {saving ? TEXT.weeklyReview.saving : TEXT.weeklyReview.save}
            </button>
            <button
              type="button"
              className="flex min-h-11 items-center rounded border border-slate-300 px-4 text-base text-slate-900 dark:border-slate-600 dark:text-slate-100"
              onClick={() => {
                setDismissed(true);
              }}
            >
              {TEXT.weeklyReview.dismiss}
            </button>
          </div>

          {error === null ? null : (
            <p role="alert" className="text-sm text-amber-700 dark:text-amber-300">
              {error === 'required'
                ? TEXT.weeklyReview.errorRequired
                : error === 'schema'
                  ? TEXT.weeklyReview.errorSchema
                  : TEXT.weeklyReview.errorStore}
            </p>
          )}
        </>
      )}
    </section>
  );
}
