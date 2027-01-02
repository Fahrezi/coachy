import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { useMemo, useState, type ReactElement } from 'react';

import type { GeneratePlanResult } from '../../../../packages/planner/src/index';
import type { Plan, Template } from '@coach/shared';

import type { AppServices } from '../app/services';
import { FormField } from '../components/form/FormField';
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
    <section className="flex flex-1 flex-col justify-between gap-[var(--form-section-gap)]">
      <div className="flex flex-col gap-[var(--form-section-gap)]">
        <div className="flex flex-col gap-2">
          <h2 className="text-[length:var(--font-size-heading)] font-extrabold leading-tight tracking-[var(--tracking-display)] text-[var(--foreground)]">
            {text.preview.heading}
          </h2>
          <p className="text-[length:var(--font-size-body)] text-[var(--muted-foreground)]">
            {text.preview.intro}
          </p>
        </div>

        <FormField
          id="onboarding-plan-start-date"
          label={text.preview.startDateLabel}
          htmlFor="onboarding-plan-start-date"
          hint={text.preview.startDateHint}
        >
          <Input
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
          />
        </FormField>

        {preview.kind === 'error' ? (
          <p role="alert" className="text-[length:var(--font-size-hint)] text-[var(--color-error)]">
            {preview.code === 'missing' ? text.preview.missingInputs : text.preview.planError}
          </p>
        ) : null}

        {preview.kind === 'saved' ? (
          <section className="flex flex-col gap-2">
            <h3 className="text-base font-semibold text-[var(--foreground)]">
              {text.preview.savedPlanHeading}
            </h3>
            <p className="text-[length:var(--font-size-body)] text-[var(--muted-foreground)]">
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

        {preview.kind === 'result' ? <PlanWarnings warnings={preview.result.warnings} /> : null}

        <p className="text-[length:var(--font-size-hint)] text-[var(--muted-foreground)]">
          {text.notInBuild}
        </p>
      </div>

      {preview.kind === 'result' || saveStatus !== 'idle' ? (
        <div className="flex flex-col gap-2">
          {preview.kind === 'result' ? (
            <Button
              type="button"
              disabled={saveStatus === 'saving'}
              onClick={() => void handleSave(preview.result.plan)}
              className="min-h-11 h-14 w-full text-[length:var(--font-size-body)] font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] active:opacity-90 disabled:opacity-50"
            >
              {text.savePlanAction}
            </Button>
          ) : null}
          {saveStatus === 'saving' ? <LoadingLine text={text.saving} /> : null}
          {saveStatus === 'saved' ? (
            <p role="status" className="text-center text-[length:var(--font-size-hint)] text-[var(--foreground)]">
              {text.planSaved}
            </p>
          ) : null}
          {saveStatus === 'error' ? (
            <p role="alert" className="text-[length:var(--font-size-hint)] text-[var(--color-error)]">
              {text.planSaveFailed}
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
