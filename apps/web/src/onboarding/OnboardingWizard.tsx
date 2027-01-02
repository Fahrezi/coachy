import { ArrowRight } from 'lucide-react';
import { useMemo, useState, type ReactElement } from 'react';
import { useNavigate } from 'react-router-dom';

import type { TemplateIssue } from '../../../../packages/planner/src/index';
import type { FitnessProfile, Goal, Plan, Template } from '@coach/shared';

import type { AppServices } from '../app/services';
import { useResource } from '../app/useResource';
import { Button } from '../components/ui/button';
import { localToday, defaultStartDate } from './dates';
import { computeFeasibility, type FeasibilityView } from './derivations';
import { loadBuiltinTemplate } from './builtinTemplates';
import { cloneDemoGoal, cloneDemoProfile, saveDemoProfile } from './demoProfile';
import {
  goalFormFromInput,
  validateGoalForm,
  type GoalErrorCode,
  type GoalFormValues,
  emptyGoalForm,
} from './goalForm';
import {
  emptyProfileForm,
  profileFormFromInput,
  validateProfileForm,
  type ProfileError,
  type ProfileFormValues,
} from '../fitness/profileForm';
import {
  deriveStepId,
  goalInputFromRecord,
  loadWizardRecords,
  profileInputFromRecord,
  writeGoalRecord,
  writeProfileRecord,
  type WizardRecords,
} from './store';
import { readTemplateFile } from './templateUpload';
import { StepAvailability } from './StepAvailability';
import { StepFeasibility } from './StepFeasibility';
import { StepFitness } from './StepFitness';
import { StepGoal } from './StepGoal';
import { StepPlanPreview } from './StepPlanPreview';
import { StepTemplate } from './StepTemplate';
import type { FitnessProfileInput, GoalInput, OnboardingStepId } from './types';
import { ONBOARDING_STEPS } from './types';
import { WizardStepIndicator } from './WizardStepIndicator';
import { ErrorLine, LoadingLine } from '../ui/states';
import { useFormHeaderRegistration } from '../ui/formHeader';
import { UI_TRANSLATION_EN, formatUiText } from '../ui/translation';

/** The onboarding wizard: steps 1-6 with local save at every step (REQ-F02-1 .. REQ-F02-9). */
export function OnboardingWizard({ services }: { readonly services: AppServices }): ReactElement {
  const resource = useResource(loadWizardRecords, []);

  if (resource.status === 'loading') {
    return <LoadingLine />;
  }

  if (resource.status === 'error') {
    return <ErrorLine onRetry={resource.reload} />;
  }

  if (resource.data === null) {
    return <ErrorLine onRetry={resource.reload} />;
  }

  return <WizardBody services={services} records={resource.data} />;
}

function WizardBody({
  services,
  records,
}: {
  readonly services: AppServices;
  readonly records: WizardRecords;
}): ReactElement {
  const text = UI_TRANSLATION_EN.onboarding;
  const navigate = useNavigate();
  const today = useMemo(() => localToday(services), [services]);
  const [step, setStep] = useState<OnboardingStepId>(() => deriveStepId(records));
  const [goalForm, setGoalForm] = useState<GoalFormValues>(() =>
    records.goal === null ? emptyGoalForm() : goalFormFromInput(goalInputFromRecord(records.goal)),
  );
  const [profileForm, setProfileForm] = useState<ProfileFormValues>(() =>
    records.profile === null
      ? emptyProfileForm()
      : profileFormFromInput(profileInputFromRecord(records.profile)),
  );
  const [goalRecord, setGoalRecord] = useState<Goal | null>(records.goal);
  const [profileRecord, setProfileRecord] = useState<FitnessProfile | null>(records.profile);
  const [savedGoal, setSavedGoal] = useState<GoalInput | null>(() =>
    records.goal === null ? null : goalInputFromRecord(records.goal),
  );
  const [savedProfile, setSavedProfile] = useState<FitnessProfileInput | null>(() =>
    records.profile === null ? null : profileInputFromRecord(records.profile),
  );
  const [plan, setPlan] = useState<Plan | null>(records.plan);
  const [goalErrors, setGoalErrors] = useState<readonly GoalErrorCode[]>([]);
  const [profileErrors, setProfileErrors] = useState<readonly ProfileError[]>([]);
  const [stepError, setStepError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [demoLoaded, setDemoLoaded] = useState(false);
  const [template, setTemplate] = useState<Template | null>(null);
  const [templateSource, setTemplateSource] = useState<'builtin' | 'upload' | null>(null);
  const [templateIssues, setTemplateIssues] = useState<readonly TemplateIssue[]>([]);
  const [templateLoadFailed, setTemplateLoadFailed] = useState(false);

  const feasibilityState = useMemo<{
    readonly view: FeasibilityView | null;
    readonly failure: 'none' | 'noBaseline' | 'invalid';
  }>(() => {
    if (step !== 4) {
      return { view: null, failure: 'none' };
    }

    if (savedGoal === null || savedProfile === null) {
      return { view: null, failure: 'invalid' };
    }

    try {
      const view = computeFeasibility(savedProfile, savedGoal, defaultStartDate(today), today);

      if (view === null) {
        return { view: null, failure: 'noBaseline' };
      }

      return { view, failure: 'none' };
    } catch {
      return { view: null, failure: 'invalid' };
    }
  }, [step, savedGoal, savedProfile, today]);

  function demoInputs(): { goal: GoalInput; profile: FitnessProfileInput } {
    return { goal: cloneDemoGoal(), profile: cloneDemoProfile() };
  }

  function goBack(): void {
    setStepError(null);
    setStep((current) => (current > 1 ? ((current - 1) as OnboardingStepId) : current));
  }

  async function handleLoadDemo(): Promise<void> {
    setStepError(null);
    setGoalErrors([]);
    setProfileErrors([]);

    // Fill the wizard immediately from the Appendix A fixture, then save the normal records.
    const demo = demoInputs();
    setGoalForm(goalFormFromInput(demo.goal));
    setProfileForm(profileFormFromInput(demo.profile));
    setSavedGoal(demo.goal);
    setSavedProfile(demo.profile);
    setDemoLoaded(true);

    try {
      const saved = await saveDemoProfile(services, {
        goal: goalRecord,
        profile: profileRecord,
      });
      setGoalRecord(saved.goal);
      setProfileRecord(saved.profile);
    } catch {
      setDemoLoaded(false);
      setStepError(text.demoFailed);
    }
  }

  async function handleNext(): Promise<void> {
    setStepError(null);

    if (step === 1) {
      const validation = validateGoalForm(goalForm);

      if (!validation.ok) {
        setGoalErrors(validation.errors);
        return;
      }

      setBusy(true);

      try {
        const stored = await writeGoalRecord(services, validation.input, goalRecord);
        setGoalRecord(stored);
        setSavedGoal(goalInputFromRecord(stored));
        setGoalErrors([]);
        setStep(2);
      } catch {
        setStepError(text.saveFailed);
      } finally {
        setBusy(false);
      }
      return;
    }

    if (step === 2 || step === 3) {
      const validation = validateProfileForm(profileForm, { requireResults: true });

      if (!validation.ok) {
        setProfileErrors(validation.errors);
        return;
      }

      setBusy(true);

      try {
        const stored = await writeProfileRecord(services, validation.input, profileRecord);
        setProfileRecord(stored);
        setSavedProfile(profileInputFromRecord(stored));
        setProfileErrors([]);
        setStep(step === 2 ? 3 : 4);
      } catch {
        setStepError(text.saveFailed);
      } finally {
        setBusy(false);
      }
      return;
    }

    if (step === 4) {
      if (feasibilityState.view !== null) {
        setStep(5);
      }
      return;
    }

    if (step === 5) {
      if (template !== null) {
        setStep(6);
      }
    }
  }

  function handleSelectBuiltin(): void {
    setTemplateLoadFailed(false);

    try {
      const loaded = loadBuiltinTemplate();
      setTemplate(loaded);
      setTemplateSource('builtin');
      setTemplateIssues([]);
    } catch {
      setTemplate(null);
      setTemplateSource(null);
      setTemplateIssues([]);
      setTemplateLoadFailed(true);
    }
  }

  async function handleUploadFile(file: File): Promise<void> {
    setTemplateLoadFailed(false);

    try {
      const result = await readTemplateFile(file);

      if ('template' in result) {
        setTemplate(result.template);
        setTemplateSource('upload');
        setTemplateIssues([]);
        return;
      }

      setTemplate(null);
      setTemplateSource(null);
      setTemplateIssues(result.issues);
    } catch {
      setTemplate(null);
      setTemplateSource(null);
      setTemplateIssues([
        { path: '$', message: UI_TRANSLATION_EN.onboarding.template.uploadUnreadable },
      ]);
    }
  }

  const nextDisabled =
    busy || (step === 4 && feasibilityState.view === null) || (step === 5 && template === null);
  const stepHeaderLabel = formatUiText(text.stepOf, {
    current: String(step),
    total: String(ONBOARDING_STEPS.length),
  });

  useFormHeaderRegistration({
    stepLabel: stepHeaderLabel,
    onBack: () => {
      if (step === 1) {
        navigate('/');
        return;
      }

      goBack();
    },
  });

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col gap-[var(--form-section-gap)]">
      <WizardStepIndicator current={step} />

      {step === 1 ? (
        <>
          <StepGoal
            values={goalForm}
            onChange={setGoalForm}
            errors={goalErrors}
            demoLoaded={demoLoaded}
            disabled={busy}
            busy={busy}
            onContinue={() => void handleNext()}
            onLoadDemo={() => void handleLoadDemo()}
          />
          {stepError === null ? null : (
            <p
              role="alert"
              className="text-[length:var(--font-size-hint)] text-[var(--color-error)]"
            >
              {stepError}
            </p>
          )}
        </>
      ) : (
        <div className="flex flex-1 flex-col justify-between gap-[var(--form-section-gap)]">
          <div className="flex flex-1 flex-col gap-[var(--form-section-gap)]">
            {step === 2 ? (
              <StepFitness
                values={profileForm}
                onChange={setProfileForm}
                errors={profileErrors}
                disabled={busy}
              />
            ) : null}

            {step === 3 ? (
              <StepAvailability
                values={profileForm}
                onChange={setProfileForm}
                errors={profileErrors}
                disabled={busy}
              />
            ) : null}

            {step === 4 ? (
              <StepFeasibility
                view={feasibilityState.view}
                failure={feasibilityState.failure}
                onBackToGoal={() => setStep(1)}
                onBackToFitness={() => setStep(2)}
              />
            ) : null}

            {step === 5 ? (
              <StepTemplate
                template={template}
                templateSource={templateSource}
                issues={templateIssues}
                loadFailed={templateLoadFailed}
                disabled={busy}
                onSelectBuiltin={handleSelectBuiltin}
                onUploadFile={(file) => void handleUploadFile(file)}
              />
            ) : null}

            {step === 6 ? (
              <StepPlanPreview
                services={services}
                template={template}
                profile={savedProfile}
                goal={savedGoal}
                savedPlan={plan}
                today={today}
                onPlanSaved={(saved) => {
                  setPlan(saved);
                  navigate('/');
                }}
              />
            ) : null}

            {stepError === null ? null : (
              <p
                role="alert"
                className="text-[length:var(--font-size-hint)] text-[var(--color-error)]"
              >
                {stepError}
              </p>
            )}
          </div>

          {step < 6 ? (
            <div className="flex flex-col gap-2">
              <Button
                type="button"
                onClick={() => void handleNext()}
                disabled={nextDisabled}
                className="min-h-11 h-14 w-full text-[length:var(--font-size-body)] font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] active:opacity-90 disabled:opacity-50"
              >
                <span>{text.next}</span>
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Button>
              {busy ? (
                <p
                  role="status"
                  className="text-center text-[length:var(--font-size-hint)] text-[var(--muted-foreground)]"
                >
                  {text.saving}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
