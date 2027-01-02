import { motion, useReducedMotion } from 'motion/react';
import { useMemo, useState, type ReactElement } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import type { AppServices } from '../app/services';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import type { ProfileError, ProfileFormValues } from '../fitness/profileForm';
import { localToday } from '../onboarding/dates';
import type { GoalFormValues } from '../onboarding/goalForm';
import type { WizardRecords } from '../onboarding/store';
import type { FitnessProfileInput, GoalInput } from '../onboarding/types';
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
const STEP_EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

export interface PlanUpdateWizardProps {
  readonly services: AppServices;
  readonly records: WizardRecords;
}

export function PlanUpdateWizard({ services, records }: PlanUpdateWizardProps): ReactElement {
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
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

  function previewFrom(goal: GoalInput, profile: FitnessProfileInput): boolean {
    try {
      const built = buildPlanUpdatePreview({
        records,
        goal,
        profile,
        today,
      });

      if (built === null) {
        setPreview(null);
        setRequirementsState('nobaseline');
        return false;
      }

      setPreview(built);
      setRequirementsState('ok');
      return true;
    } catch {
      setPreview(null);
      setRequirementsState('error');
      return false;
    }
  }

  function goToStep(target: PlanUpdateStepId): void {
    if (applying) {
      return;
    }

    setApplyError(false);

    if (target === 1) {
      setStep(1);
      return;
    }

    if (target === 2) {
      setStep(2);
      return;
    }

    const goalValidation = validatePlanUpdateGoal(goalForm, today);

    if (!goalValidation.ok) {
      setGoalErrors(goalValidation.errors);
      setStep(1);
      return;
    }

    setGoalErrors([]);
    setGoalInput(goalValidation.input);

    const conditionValidation = validatePlanUpdateCondition(profileForm);

    if (!conditionValidation.ok) {
      setProfileErrors(conditionValidation.errors);
      setStep(2);
      return;
    }

    setProfileErrors([]);
    const ready = previewFrom(goalValidation.input, conditionValidation.input);
    setStep(target === 4 && ready ? 4 : 3);
  }

  function handleGoalNext(): void {
    const validation = validatePlanUpdateGoal(goalForm, today);

    if (!validation.ok) {
      setGoalErrors(validation.errors);
      return;
    }

    setGoalErrors([]);
    setApplyError(false);
    setGoalInput(validation.input);
    setStep(2);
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
    if (target === step) {
      return;
    }

    goToStep(target);
  }

  return (
    <div className="flex flex-col gap-4 text-[var(--foreground)]">
      <WizardProgress step={step} onSelect={handleStepSelect} />

      <motion.div
        key={step}
        className="flex flex-col gap-4"
        initial={reduceMotion === true ? { opacity: 0 } : { opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: STEP_EASE_OUT }}
      >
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
      </motion.div>

      <Card className="flex flex-wrap items-center justify-between gap-2 p-4">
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
            <Button
              variant="default"
              onClick={() => {
                goToStep(3);
              }}
              disabled={applying}
            >
              {TEXT.requirements.next}
            </Button>
          ) : null}
          {step === 3 ? (
            <Button
              variant="default"
              onClick={() => {
                goToStep(4);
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
