import type { ReactElement } from 'react';

import { ProfileEditor, ProfileErrorList } from '../fitness/ProfileEditor';
import type { ProfileError, ProfileFormValues } from '../fitness/profileForm';
import { UI_TRANSLATION_EN } from '../ui/translation';

export interface StepAvailabilityProps {
  readonly values: ProfileFormValues;
  readonly onChange: (next: ProfileFormValues) => void;
  readonly errors: readonly ProfileError[];
  readonly disabled?: boolean;
}

/** Wizard step 3: run days and strength days, unique weekdays, run days per week derived. */
export function StepAvailability({
  values,
  onChange,
  errors,
  disabled = false,
}: StepAvailabilityProps): ReactElement {
  const text = UI_TRANSLATION_EN.onboarding.availability;

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold text-[var(--foreground)]">{text.heading}</h2>
      <ProfileEditor
        idPrefix="onboarding-availability"
        values={values}
        onChange={onChange}
        mode="availability"
        disabled={disabled}
        errors={errors}
      />
      <ProfileErrorList id="onboarding-availability-profile-errors" errors={errors} />
    </section>
  );
}
