import { useMemo, useState, type ReactElement } from 'react';

import type { GeneratePlanResult } from '../../../../packages/planner/src/index';
import type { Plan, Template } from '@coach/shared';

import type { AppServices } from '../app/services';
import { LoadingLine } from '../ui/states';
import { UI_TRANSLATION_EN } from '../ui/translation';
import { defaultStartDate } from './dates';
import { previewPlan } from './derivations';
import { PlanCalendar, PlanWarnings, PlanWeekList } from './PlanViews';
import { writePlanRecord } from './store';
import type { FitnessProfileInput, GoalInput } from './types';

type PreviewState =
  | { readonly kind: 'result'; readonly result: GeneratePlanResult }
  | { readonly kind: 'saved'; readonly plan: Plan }
  | { readonly kind: 'error'; readonly code: 'missing' | 'plan' };

const INPUT_CLASS =
  'min-h-11 w-full rounded-md border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-base text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] aria-invalid:border-[var(--destructive)] min-h-11 w-full px-3 text-base';
const LABEL_CLASS = 'text-base font-medium text-[var(--foreground)] dark:text-[var(--foreground)]';

export interface StepPlanPreviewProps {
  readonly services: AppServices;
  readonly template: Template | null;
  readonly profile: FitnessProfileInput | null;
  readonly goal: GoalInput | null;
  readonly savedPlan: Plan | null;
  readonly today: string;
  readonly onPlanSaved: (plan: Plan) => void;
}

/** Wizard step 6: plan calendar, week list, warnings and Save plan (REQ-F02-7). */
export function StepPlanPreview({
  services,
  template,
  profile,
  goal,
  savedPlan,
  today,
  onPlanSaved,
}: StepPlanPreviewProps): ReactElement {
  const text = UI_TRANSLATION_EN.onboarding;
  const [startDate, setStartDate] = useState(() => defaultStartDate(today));
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  const preview = useMemo<PreviewState>(() => {
    if (template !== null && profile !== null && goal !== null) {
      try {
        return {
          kind: 'result',
          result: previewPlan(template, profile, goal, startDate, today),
        };
      } catch {
        return { kind: 'error', code: 'plan' };
      }
    }

    if (savedPlan !== null) {
      return { kind: 'saved', plan: savedPlan };
    }

    return { kind: 'error', code: 'missing' };
  }, [template, profile, goal, savedPlan, startDate, today]);

  async function handleSave(plan: Plan): Promise<void> {
    setSaveStatus('saving');

    try {
      const stored = await writePlanRecord(services, plan);
      setSaveStatus('saved');
      onPlanSaved(stored);
    } catch {
      setSaveStatus('error');
    }
  }

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
        {text.preview.heading}
      </h2>
      <p className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
        {text.preview.intro}
      </p>

      <div className="flex flex-col gap-2">
        <label htmlFor="onboarding-plan-start-date" className={LABEL_CLASS}>
          {text.preview.startDateLabel}
        </label>
        <input
          id="onboarding-plan-start-date"
          type="date"
          value={startDate}
          aria-describedby="onboarding-plan-start-date-hint"
          onChange={(event) => {
            setStartDate(event.target.value);
            if (saveStatus === 'saved') {
              setSaveStatus('idle');
            }
          }}
          className={INPUT_CLASS}
        />
        <p
          id="onboarding-plan-start-date-hint"
          className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]"
        >
          {text.preview.startDateHint}
        </p>
      </div>

      {preview.kind === 'error' ? (
        <p role="alert" className="text-base text-[var(--warning)] text-[var(--warning)]">
          {preview.code === 'missing' ? text.preview.missingInputs : text.preview.planError}
        </p>
      ) : null}

      {preview.kind === 'saved' ? (
        <section className="flex flex-col gap-2">
          <h3 className="text-base font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
            {text.preview.savedPlanHeading}
          </h3>
          <p className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
            {text.preview.savedPlanIntro}
          </p>
        </section>
      ) : null}

      {preview.kind === 'result' || preview.kind === 'saved' ? (
        <>
          <PlanCalendar plan={preview.kind === 'result' ? preview.result.plan : preview.plan} />
          <PlanWeekList plan={preview.kind === 'result' ? preview.result.plan : preview.plan} />
        </>
      ) : null}

      {preview.kind === 'result' ? (
        <>
          <PlanWarnings warnings={preview.result.warnings} />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={saveStatus === 'saving'}
              onClick={() => void handleSave(preview.result.plan)}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-transparent bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] min-h-11 px-3 text-sm font-medium disabled:opacity-60 dark:bg-[var(--primary)]"
            >
              {text.savePlanAction}
            </button>
          </div>
        </>
      ) : null}

      {saveStatus === 'saving' ? <LoadingLine text={text.saving} /> : null}
      {saveStatus === 'saved' ? (
        <p
          role="status"
          className="text-base text-[var(--foreground)] dark:text-[var(--foreground)]"
        >
          {text.planSaved}
        </p>
      ) : null}
      {saveStatus === 'error' ? (
        <p role="alert" className="text-base text-[var(--warning)] text-[var(--warning)]">
          {text.planSaveFailed}
        </p>
      ) : null}

      <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
        {text.notInBuild}
      </p>
    </section>
  );
}
