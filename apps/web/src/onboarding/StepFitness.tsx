import type { ReactElement } from 'react';

import { ProfileEditor, ProfileErrorList } from '../fitness/ProfileEditor';
import type { ProfileError, ProfileFormValues } from '../fitness/profileForm';
import { UI_TRANSLATION_EN } from '../ui/translation';

export interface StepFitnessProps {
  readonly values: ProfileFormValues;
  readonly onChange: (next: ProfileFormValues) => void;
  readonly errors: readonly ProfileError[];
  readonly disabled?: boolean;
}

/** Wizard step 2: race results, training volume, experience, injuries, optional HR/age. */
export function StepFitness({
  values,
  onChange,
  errors,
  disabled = false,
}: StepFitnessProps): ReactElement {
  const text = UI_TRANSLATION_EN.onboarding.fitness;

  return (
    <section className="flex flex-col gap-[var(--form-section-gap)]">
      <div className="flex flex-col gap-2">
        <h2 className="text-[length:var(--font-size-heading)] font-extrabold leading-tight tracking-[var(--tracking-display)] text-[var(--foreground)]">
          {text.heading}
        </h2>
        <p className="text-[length:var(--font-size-body)] text-[var(--muted-foreground)]">
          {text.intro}
        </p>
      </div>
      <ProfileEditor
        idPrefix="onboarding-fitness"
        values={values}
        onChange={onChange}
        mode="fitness"
        disabled={disabled}
        errors={errors}
      />
      <ProfileErrorList id="onboarding-fitness-profile-errors" errors={errors} />
    </section>
  );
}
