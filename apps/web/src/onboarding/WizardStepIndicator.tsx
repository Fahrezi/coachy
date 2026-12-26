import type { ReactElement } from 'react';

import { UI_TRANSLATION_EN, formatUiText } from '../ui/translation';
import { ONBOARDING_STEPS, type OnboardingStepId } from './types';

/**
 * The text step indicator (REQ-F02-1, REQ-F02-12).
 *
 * Every step is named in text and the current step carries `aria-current="step"` plus a text
 * "Step N of 6: label" line, so meaning never relies on color.
 */
export function WizardStepIndicator({
  current,
}: {
  readonly current: OnboardingStepId;
}): ReactElement {
  const text = UI_TRANSLATION_EN.onboarding;
  const currentDefinition =
    ONBOARDING_STEPS.find((step) => step.id === current) ?? ONBOARDING_STEPS[0];

  return (
    <div className="flex flex-col gap-2">
      <ol
        aria-label={text.stepIndicatorLabel}
        className="flex flex-wrap gap-2 text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]"
      >
        {ONBOARDING_STEPS.map((step) => {
          const isCurrent = step.id === current;

          return (
            <li
              key={step.id}
              aria-current={isCurrent ? 'step' : undefined}
              className={`rounded border px-2 py-1 ${
                isCurrent
                  ? 'border-[var(--primary-strong)] font-semibold text-[var(--foreground)]'
                  : 'border-[var(--border)] text-[var(--muted-foreground)]'
              }`}
            >
              {step.id}. {text.steps[step.key]}{' '}
            </li>
          );
        })}
      </ol>
      <p className="text-base font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">
        {formatUiText(text.stepNumber, {
          current: String(current),
          label: text.steps[currentDefinition.key],
        })}
      </p>
    </div>
  );
}
