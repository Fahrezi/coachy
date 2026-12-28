import { useMemo, useState, type ReactElement } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import type { AppServices } from '../app/services';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import type { ProfileError, ProfileFormValues } from '../fitness/profileForm';
import { localToday } from '../onboarding/dates';
import type { GoalFormValues } from '../onboarding/goalForm';
import type { WizardRecords } from '../onboarding/store';
import type { GoalInput } from '../onboarding/types';
import { UI_TRANSLATION_EN } from '../ui/translation';
import {
  initialGoalForm,
  initialProfileForm,
  validatePlanUpdateCondition,
  validatePlanUpdateGoal,
  type PlanUpdateGoalErrorCode,
} from './formState';
import { buildPlanUpdatePreview } from './requirements';
import { applyPlanUpdate } from './service';
import { StepCondition } from './StepCondition';
import { StepGoalType } from './StepGoalType';
import { StepRequirements, type RequirementsState } from './StepRequirements';
import { StepReviewApply } from './StepReviewApply';
import type { PlanUpdatePreview, PlanUpdateStepId } from './types';
import { WizardProgress } from './WizardProgress';

const TEXT = UI_TRANSLATION_EN.planUpdate;

export interface PlanUpdateWizardProps {
  readonly services: AppServices;
  readonly records: WizardRecords;
}

export function PlanUpdateWizard({ services, records }: PlanUpdateWizardProps): ReactElement {
  const navigate = useNavigate();
  const today = useMemo(() => localToday(services), [services]);
  const [step, setStep] = useState<PlanUpdateStepId>(1);
  const [goalForm, setGoalForm] = useState<GoalFormValues>(() => initialGoalForm(records));
  const [profileForm, setProfileForm] = useState<ProfileFormValues>(() =>
    initialProfileForm(records),
  );
  const [goalErrors, setGoalErrors] = useState<readonly PlanUpdateGoalErrorCode[]>([]);
  const [profileErrors, setProfileErrors] = useState<readonly ProfileError[]>([]);
  const [goalInput, setGoalInput] = useState<GoalInput | null>(null);
  const [preview, setPreview] = useState<PlanUpdatePreview | null>(null);
  const [requirementsState, setRequirementsState] = useState<RequirementsState>('ok');
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState(false);

  const cancelLink = (
    <Button variant="ghost" asChild>
      <Link to="/plan">{TEXT.cancel}</Link>
    </Button>
  );

  function handleGoalChange(next: GoalFormValues): void {
    setGoalForm(next);
    if (goalErrors.length > 0) {
      setGoalErrors([]);
    }
  }

  function handleProfileChange(next: ProfileFormValues): void {
    setProfileForm(next);
    if (profileErrors.length > 0) {
      setProfileErrors([]);
    }
  }

  function handleGoalNext(): void {
    const validation = validatePlanUpdateGoal(goalForm, today);

    if (!validation.ok) {
      setGoalErrors(validation.errors);
      return;
    }

    setGoalErrors([]);
    setGoalInput(validation.input);
    setStep(2);
  }

  function handleConditionNext(): void {
    if (goalInput === null) {
      setStep(1);
      return;
    }

    const validation = validatePlanUpdateCondition(profileForm);

    if (!validation.ok) {
      setProfileErrors(validation.errors);
      return;
    }

    setProfileErrors([]);

    try {
      const built = buildPlanUpdatePreview({
        records,
        goal: goalInput,
        profile: validation.input,
        today,
      });

      if (built === null) {
        setPreview(null);
        setRequirementsState('nobaseline');
      } else {
        setPreview(built);
        setRequirementsState('ok');
      }
    } catch {
      setPreview(null);
      setRequirementsState('error');
    }

    setApplyError(false);
    setStep(3);
  }

  function handleBack(): void {
    setApplyError(false);
    setStep((current) => (current > 1 ? ((current - 1) as PlanUpdateStepId) : current));
  }

  async function handleApply(): Promise<void> {
    if (goalInput === null || preview === null) {
      return;
    }

    const validation = validatePlanUpdateCondition(profileForm);

    if (!validation.ok) {
      setProfileErrors(validation.errors);
      setStep(2);
      return;
    }

    setApplying(true);
    setApplyError(false);

    try {
      await applyPlanUpdate(services, goalInput, validation.input);
      navigate('/plan', { replace: true, state: { planUpdated: true } });
    } catch {
      setApplying(false);
      setApplyError(true);
    }
  }

  function handleStepSelect(target: PlanUpdateStepId): void {
    if (applyError) {
      return;
    }
    if (target === 1 || target === 2) {
      setApplyError(false);
      setStep(target);
      return;
    }
    if (preview === null || requirementsState !== 'ok') {
      return;
    }
    if (target === 3) {
      setStep(3);
      return;
    }
    if (goalInput !== null) {
      setStep(4);
    }
  }

  return (
    <div className="flex flex-col gap-4 text-[var(--foreground)]">
      <WizardProgress step={step} onSelect={handleStepSelect} />

      {step === 1 ? (
        <StepGoalType
          values={goalForm}
          onChange={handleGoalChange}
          errors={goalErrors}
          disabled={applying}
        />
      ) : null}

      {step === 2 ? (
        <StepCondition
          values={profileForm}
          onChange={handleProfileChange}
          errors={profileErrors}
          disabled={applying}
        />
      ) : null}

      {step === 3 ? (
        <StepRequirements preview={preview} state={requirementsState} goal={goalInput} />
      ) : null}

      {step === 4 && preview !== null && goalInput !== null ? (
        <StepReviewApply preview={preview} goal={goalInput} applyError={applyError} />
      ) : null}

      <Card className="flex flex-wrap items-center justify-between gap-2 p-3">
        <div className="flex flex-wrap items-center gap-2">
          {step > 1 ? (
            <Button variant="secondary" onClick={handleBack} disabled={applying}>
              {TEXT.back}
            </Button>
          ) : null}
          {cancelLink}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {step === 1 ? (
            <Button variant="default" onClick={handleGoalNext} disabled={applying}>
              {TEXT.next}
            </Button>
          ) : null}
          {step === 2 ? (
            <Button variant="default" onClick={handleConditionNext} disabled={applying}>
              {TEXT.requirements.next}
            </Button>
          ) : null}
          {step === 3 ? (
            <Button
              variant="default"
              onClick={() => {
                setStep(4);
              }}
              disabled={requirementsState !== 'ok' || preview === null}
            >
              {TEXT.requirements.next}
            </Button>
          ) : null}
          {step === 4 ? (
            <Button variant="default" onClick={() => void handleApply()} disabled={applying}>
              {applying ? TEXT.applying : TEXT.apply}
            </Button>
          ) : null}
        </div>
      </Card>
    </div>
  );
}
