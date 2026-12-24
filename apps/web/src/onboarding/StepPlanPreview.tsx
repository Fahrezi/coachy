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
  'min-h-11 w-full rounded border border-slate-300 bg-white px-3 text-base text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100';
const LABEL_CLASS = 'text-base font-medium text-slate-800 dark:text-slate-200';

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
      <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
        {text.preview.heading}
      </h2>
      <p className="text-base text-slate-700 dark:text-slate-300">{text.preview.intro}</p>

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
          className="text-sm text-slate-700 dark:text-slate-300"
        >
          {text.preview.startDateHint}
        </p>
      </div>

      {preview.kind === 'error' ? (
        <p role="alert" className="text-base text-amber-800 dark:text-amber-300">
          {preview.code === 'missing' ? text.preview.missingInputs : text.preview.planError}
        </p>
      ) : null}

      {preview.kind === 'saved' ? (
        <section className="flex flex-col gap-2">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {text.preview.savedPlanHeading}
          </h3>
          <p className="text-base text-slate-700 dark:text-slate-300">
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
              className="min-h-11 rounded border border-slate-900 bg-slate-900 px-3 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60 dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
            >
              {text.savePlanAction}
            </button>
          </div>
        </>
      ) : null}

      {saveStatus === 'saving' ? <LoadingLine text={text.saving} /> : null}
      {saveStatus === 'saved' ? (
        <p role="status" className="text-base text-slate-800 dark:text-slate-200">
          {text.planSaved}
        </p>
      ) : null}
      {saveStatus === 'error' ? (
        <p role="alert" className="text-base text-amber-800 dark:text-amber-300">
          {text.planSaveFailed}
        </p>
      ) : null}

      <p className="text-sm text-slate-700 dark:text-slate-300">{text.notInBuild}</p>
    </section>
  );
}
