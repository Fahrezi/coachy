import type { ReactElement } from 'react';

import { ProfileEditor, ProfileErrorList } from '../fitness/ProfileEditor';
import type { ProfileError, ProfileFormValues } from '../fitness/profileForm';
import { UI_TRANSLATION_EN } from '../ui/translation';

const TEXT = UI_TRANSLATION_EN.planUpdate;

export interface StepConditionProps {
  readonly values: ProfileFormValues;
  readonly onChange: (next: ProfileFormValues) => void;
  readonly errors: readonly ProfileError[];
  readonly disabled?: boolean;
}

export function StepCondition({
  values,
  onChange,
  errors,
  disabled = false,
}: StepConditionProps): ReactElement {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold text-[var(--foreground)]">{TEXT.condition.heading}</h2>
      <p className="text-base text-[var(--muted-foreground)]">{TEXT.condition.intro}</p>
      <p className="text-sm text-[var(--muted-foreground)]">{TEXT.condition.resultHint}</p>
      <ProfileEditor
        idPrefix="plan-update"
        values={values}
        onChange={onChange}
        mode="full"
        disabled={disabled}
        errors={errors}
      />
      <p className="text-sm text-[var(--muted-foreground)]">{TEXT.condition.otherTrainingHint}</p>
      <ProfileErrorList id="plan-update-profile-errors" errors={errors} />
    </section>
  );
}
