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
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
        {text.heading}
      </h2>
      <p className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
        {text.intro}
      </p>
      <ProfileEditor
        idPrefix="onboarding-fitness"
        values={values}
        onChange={onChange}
        mode="fitness"
        disabled={disabled}
      />
      <ProfileErrorList errors={errors} />
    </section>
  );
}
