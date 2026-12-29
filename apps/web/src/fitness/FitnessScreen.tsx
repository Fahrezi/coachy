import { useMemo, useState, type ReactElement } from 'react';

import { selectBaselineVdot } from '@coach/fitness';
import type { FitnessProfile } from '@coach/shared';

import { useDistanceUnits, type AppServices } from '../app/services';
import { useResource } from '../app/useResource';
import { AppLink } from '../components/AppLink';
import { Button } from '../components/ui/button';
import { localToday } from '../onboarding/dates';
import { saveDemoProfile } from '../onboarding/demoProfile';
import { writePlanRecord } from '../onboarding/store';
import { ProfileEditor, ProfileErrorList, weekdayLabel } from './ProfileEditor';
import { formatDistanceKm, formatNumber } from '../ui/formatters';
import {
  formatTimeDisplay,
  profileFormFromInput,
  validateProfileForm,
  type ProfileError,
  type ProfileFormValues,
} from './profileForm';
import { RebaselineDiff } from './RebaselineDiff';
import {
  loadFitnessRecords,
  previewRebaseline,
  saveProfile,
  type RebaselinePreview,
} from './service';
import { EmptyLine, ErrorLine, LoadingLine } from '../ui/states';
import { UI_TRANSLATION_EN, formatUiText } from '../ui/translation';

const SECONDARY_BUTTON_CLASS =
  'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-[var(--input)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] min-h-11 px-3 text-sm font-medium disabled:opacity-60 dark:bg-[var(--card)]';
const PRIMARY_BUTTON_CLASS =
  'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-transparent bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] min-h-11 px-3 text-sm font-medium disabled:opacity-60 dark:bg-[var(--primary)]';

function defaultForm(profile: FitnessProfile): ProfileFormValues {
  return profileFormFromInput({
    results: profile.results.map((result) => ({ ...result })),
    longestRecentRunKm: profile.longestRecentRunKm,
    avgWeeklyKm4w: profile.avgWeeklyKm4w,
    runsPerWeek: profile.runsPerWeek,
    runDays: [...profile.runDays],
    strengthDays: [...profile.strengthDays],
    experienceMonths: profile.experienceMonths,
    injuryHistory: profile.injuryHistory,
    ...(profile.restingHr === undefined ? {} : { restingHr: profile.restingHr }),
    ...(profile.maxHr === undefined ? {} : { maxHr: profile.maxHr }),
    ...(profile.age === undefined ? {} : { age: profile.age }),
  });
}

/** The `/fitness` screen: summary, results list, profile editor and re-baseline preview. */
export function FitnessScreen({ services }: { readonly services: AppServices }): ReactElement {
  const text = UI_TRANSLATION_EN.fitness;
  const resource = useResource(loadFitnessRecords, []);
  const [demoStatus, setDemoStatus] = useState<'idle' | 'saving' | 'loaded' | 'error'>('idle');

  async function handleLoadDemo(): Promise<void> {
    setDemoStatus('saving');

    try {
      const records = resource.data;
      await saveDemoProfile(services, {
        goal: records?.goal ?? null,
        profile: records?.profile ?? null,
      });
      setDemoStatus('loaded');
      resource.reload();
    } catch {
      setDemoStatus('error');
    }
  }

  if (resource.status === 'loading') {
    return <LoadingLine />;
  }

  if (resource.status === 'error' || resource.data === null) {
    return <ErrorLine onRetry={resource.reload} />;
  }

  const { plan, profile } = resource.data;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
        {text.intro}
      </p>
      <p className="text-sm text-[var(--muted-foreground)]">{text.profileOnlyNote}</p>
      <Button asChild variant="secondary" className="w-fit">
        <AppLink to="/plan/update">{text.updatePlanLink}</AppLink>
      </Button>

      <div className="flex flex-col gap-2">
        <div>
          <button
            type="button"
            onClick={() => void handleLoadDemo()}
            disabled={demoStatus === 'saving'}
            className={`${SECONDARY_BUTTON_CLASS} focus-visible:outline-2 active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50`}
          >
            {text.loadDemo}
          </button>
        </div>
        {demoStatus === 'loaded' ? (
          <p
            role="status"
            className="text-base text-[var(--foreground)] dark:text-[var(--foreground)]"
          >
            <span className="font-semibold">{text.demoLabel}:</span> {text.demoLoaded}
          </p>
        ) : null}
        {demoStatus === 'error' ? (
          <p role="alert" className="text-base text-[var(--warning)] text-[var(--warning)]">
            {text.demoFailed}
          </p>
        ) : null}
      </div>

      {profile === null ? (
        <EmptyLine text={text.empty} />
      ) : (
        <>
          {plan === null ? <EmptyLine text={text.empty} /> : null}
          <FitnessContent
            key={`${profile.id}:${profile.updatedAt}:${plan === null ? 'no-plan' : `${plan.id}:${plan.version}`}`}
            services={services}
            profile={profile}
          />
        </>
      )}
    </div>
  );
}

function FitnessContent({
  services,
  profile,
}: {
  readonly services: AppServices;
  readonly profile: FitnessProfile;
}): ReactElement {
  const text = UI_TRANSLATION_EN.fitness;
  const units = useDistanceUnits();
  const today = useMemo(() => localToday(services), [services]);
  const baseline = useMemo(() => selectBaselineVdot(profile.results, today), [profile, today]);
  const [currentProfile, setCurrentProfile] = useState<FitnessProfile>(profile);
  const [form, setForm] = useState<ProfileFormValues>(() => defaultForm(profile));
  const [errors, setErrors] = useState<readonly ProfileError[]>([]);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [preview, setPreview] = useState<RebaselinePreview | null>(null);
  const [previewMessage, setPreviewMessage] = useState<
    'none' | 'missing' | 'failed' | 'identical' | 'ready'
  >('none');
  const [applyStatus, setApplyStatus] = useState<
    'idle' | 'saving' | 'applied' | 'error' | 'cancelled'
  >('idle');

  async function handleSaveProfile(): Promise<void> {
    const validation = validateProfileForm(form, { requireResults: true });

    if (!validation.ok) {
      setErrors(validation.errors);
      setSaveStatus('error');
      return;
    }

    setErrors([]);
    setSaveStatus('saving');

    try {
      const stored = await saveProfile(services, validation.input);
      setCurrentProfile(stored);
      setSaveStatus('saved');
      setApplyStatus('idle');
    } catch {
      setSaveStatus('error');
    }
  }

  async function handlePreview(): Promise<void> {
    const validation = validateProfileForm(form, { requireResults: true });

    if (!validation.ok) {
      setErrors(validation.errors);
      setPreview(null);
      setPreviewMessage('none');
      return;
    }

    setErrors([]);
    setApplyStatus('idle');

    try {
      const result = await previewRebaseline(services, validation.input);

      if (result === null) {
        setPreview(null);
        setPreviewMessage('missing');
        return;
      }

      setPreview(result);
      setPreviewMessage(result.diff.identical ? 'identical' : 'ready');
    } catch {
      setPreview(null);
      setPreviewMessage('failed');
    }
  }

  async function handleApply(): Promise<void> {
    if (preview === null) {
      return;
    }

    setApplyStatus('saving');

    try {
      await writePlanRecord(services, preview.next);
      setApplyStatus('applied');
      setPreview(null);
      setPreviewMessage('none');
    } catch {
      setApplyStatus('error');
    }
  }

  function handleCancel(): void {
    setPreview(null);
    setPreviewMessage('none');
    setApplyStatus('cancelled');
  }

  const confidenceText =
    baseline === null
      ? text.confidenceUnavailable
      : baseline.confidence === 'measured'
        ? text.confidenceMeasured
        : text.confidenceStale;

  const experienceYears = Math.floor(currentProfile.experienceMonths / 12);
  const experienceMonths = currentProfile.experienceMonths % 12;

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-[var(--shadow-card)] flex flex-col gap-2 p-3">
        <h2 className="text-lg font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
          {text.profileHeading}
        </h2>
        <p className="text-base text-[var(--foreground)] dark:text-[var(--foreground)]">
          {text.currentVdotLabel}:{' '}
          {baseline === null ? text.notSet : formatNumber(baseline.vdot, 1)}
        </p>
        <p className="text-base text-[var(--foreground)] dark:text-[var(--foreground)]">
          {text.confidenceLabel}: {confidenceText}
        </p>
        <h3 className="text-base font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
          {text.resultsHeading}
        </h3>
        {currentProfile.results.length === 0 ? (
          <p className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
            {text.resultsEmpty}
          </p>
        ) : (
          <ul className="flex list-disc flex-col gap-1 pl-5 text-base text-[var(--foreground)] dark:text-[var(--foreground)]">
            {currentProfile.results.map((result, index) => (
              <li key={`${result.date}:${index}`}>
                {result.date}: {formatDistanceKm(result.distance_m, units)}{' '}
                {formatTimeDisplay(result.time_s)}
                {result.allOut
                  ? ` — ${UI_TRANSLATION_EN.onboarding.fitness.resultAllOutLabel}`
                  : ''}
              </li>
            ))}
          </ul>
        )}
        <dl className="flex flex-col gap-1 text-base">
          <dt className="font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">
            {text.longestRunLabel}
          </dt>{' '}
          <dd className="text-[var(--foreground)] dark:text-[var(--foreground)]">
            {formatNumber(currentProfile.longestRecentRunKm, 1)} km
          </dd>{' '}
          <dt className="font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">
            {text.weeklyKmLabel}
          </dt>{' '}
          <dd className="text-[var(--foreground)] dark:text-[var(--foreground)]">
            {formatNumber(currentProfile.avgWeeklyKm4w, 1)} km
          </dd>{' '}
          <dt className="font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">
            {text.experienceLabel}
          </dt>{' '}
          <dd className="text-[var(--foreground)] dark:text-[var(--foreground)]">
            {formatUiText(text.experienceValue, {
              years: String(experienceYears),
              months: String(experienceMonths),
            })}
          </dd>{' '}
          <dt className="font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">
            {text.injuryLabel}
          </dt>{' '}
          <dd className="text-[var(--foreground)] dark:text-[var(--foreground)]">
            {text.injuryValues[currentProfile.injuryHistory]}
          </dd>{' '}
          <dt className="font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">
            {text.runsPerWeekLabel}
          </dt>{' '}
          <dd className="text-[var(--foreground)] dark:text-[var(--foreground)]">
            {String(currentProfile.runsPerWeek)}
          </dd>
          {currentProfile.restingHr === undefined ? null : (
            <>
              <dt className="font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">
                {text.restingHrLabel}
              </dt>{' '}
              <dd className="text-[var(--foreground)] dark:text-[var(--foreground)]">
                {String(currentProfile.restingHr)}
              </dd>
            </>
          )}
          {currentProfile.maxHr === undefined ? null : (
            <>
              <dt className="font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">
                {text.maxHrLabel}
              </dt>{' '}
              <dd className="text-[var(--foreground)] dark:text-[var(--foreground)]">
                {String(currentProfile.maxHr)}
              </dd>
            </>
          )}
          {currentProfile.age === undefined ? null : (
            <>
              <dt className="font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">
                {text.ageLabel}
              </dt>{' '}
              <dd className="text-[var(--foreground)] dark:text-[var(--foreground)]">
                {String(currentProfile.age)}
              </dd>
            </>
          )}
          <dt className="font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">
            {text.runDaysLabel}
          </dt>{' '}
          <dd className="text-[var(--foreground)] dark:text-[var(--foreground)]">
            {currentProfile.runDays.length === 0
              ? text.notSet
              : currentProfile.runDays.map((day) => weekdayLabel(day)).join(', ')}
          </dd>{' '}
          <dt className="font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">
            {text.strengthDaysLabel}
          </dt>{' '}
          <dd className="text-[var(--foreground)] dark:text-[var(--foreground)]">
            {currentProfile.strengthDays.length === 0
              ? text.notSet
              : currentProfile.strengthDays.map((day) => weekdayLabel(day)).join(', ')}
          </dd>
        </dl>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
          {text.editHeading}
        </h2>
        <ProfileEditor
          idPrefix="fitness"
          values={form}
          onChange={setForm}
          mode="full"
          disabled={saveStatus === 'saving' || applyStatus === 'saving'}
        />
        <ProfileErrorList errors={errors} />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleSaveProfile()}
            disabled={saveStatus === 'saving'}
            className={`${PRIMARY_BUTTON_CLASS} focus-visible:outline-2 active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50`}
          >
            {text.saveProfile}
          </button>
          <button
            type="button"
            onClick={() => void handlePreview()}
            disabled={saveStatus === 'saving' || applyStatus === 'saving'}
            className={`${SECONDARY_BUTTON_CLASS} focus-visible:outline-2 active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50`}
          >
            {text.previewAction}
          </button>
        </div>
        {saveStatus === 'saving' ? <LoadingLine text={text.profileSaving} /> : null}
        {saveStatus === 'saved' ? (
          <div
            role="status"
            className="flex flex-col gap-1 text-base text-[var(--foreground)] dark:text-[var(--foreground)]"
          >
            <p>{text.profileSaved}</p>
            <p className="text-sm text-[var(--muted-foreground)]">{text.profileOnlyNote}</p>
          </div>
        ) : null}
        {saveStatus === 'error' ? (
          <p role="alert" className="text-base text-[var(--warning)] text-[var(--warning)]">
            {text.profileSaveFailed}
          </p>
        ) : null}
      </section>

      {previewMessage === 'missing' ? <p role="alert">{text.previewMissing}</p> : null}
      {previewMessage === 'failed' ? (
        <p role="alert" className="text-base text-[var(--warning)] text-[var(--warning)]">
          {text.previewFailed}
        </p>
      ) : null}

      {preview !== null ? (
        <section className="rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-[var(--shadow-card)] flex flex-col gap-2 p-3">
          <h2 className="text-lg font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
            {text.previewHeading}
          </h2>
          <p className="text-base text-[var(--foreground)] dark:text-[var(--foreground)]">
            {text.raceDateNote}
          </p>
          <h3 className="text-base font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
            {text.diffHeading}
          </h3>
          <RebaselineDiff diff={preview.diff} />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleApply()}
              disabled={applyStatus === 'saving'}
              className={`${PRIMARY_BUTTON_CLASS} focus-visible:outline-2 active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50`}
            >
              {text.apply}
            </button>
            <button
              type="button"
              onClick={handleCancel}
              disabled={applyStatus === 'saving'}
              className={`${SECONDARY_BUTTON_CLASS} focus-visible:outline-2 active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50`}
            >
              {text.cancel}
            </button>
          </div>
        </section>
      ) : null}

      {previewMessage === 'identical' && preview === null ? (
        <p className="text-base text-[var(--foreground)] dark:text-[var(--foreground)]">
          {text.previewIdentical}
        </p>
      ) : null}
      {applyStatus === 'saving' ? <LoadingLine text={text.applySaving} /> : null}
      {applyStatus === 'applied' ? (
        <p
          role="status"
          className="text-base text-[var(--foreground)] dark:text-[var(--foreground)]"
        >
          {text.applied}
        </p>
      ) : null}
      {applyStatus === 'error' ? (
        <p role="alert" className="text-base text-[var(--warning)] text-[var(--warning)]">
          {text.applyFailed}
        </p>
      ) : null}
      {applyStatus === 'cancelled' ? (
        <p
          role="status"
          className="text-base text-[var(--foreground)] dark:text-[var(--foreground)]"
        >
          {text.cancelled}
        </p>
      ) : null}
    </div>
  );
}
