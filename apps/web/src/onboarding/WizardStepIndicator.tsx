import type { ReactElement } from 'react';

import { UI_TRANSLATION_EN, formatUiText } from '../ui/translation';
import { ONBOARDING_STEPS, type OnboardingStepId } from './types';

/**
 * Segmented progress bar for the multi-step wizard. Completed and current segments use the
 * primary signal; future segments use the inactive track. Step names stay available to
 * assistive tech and in document order, so meaning never relies on color alone.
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
      <ol aria-label={text.stepIndicatorLabel} className="flex w-full items-center gap-1.5">
        {ONBOARDING_STEPS.map((step) => {
          const isCurrent = step.id === current;
          const isDone = step.id < current;

          return (
            <li
              key={step.id}
              aria-current={isCurrent ? 'step' : undefined}
              className="flex min-w-0 flex-1 flex-col gap-1"
            >
              <span
                aria-hidden="true"
                className={`h-2 w-full rounded-full ${
                  isCurrent || isDone ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-track)]'
                }`}
              />
              <span className="sr-only">
                {` ${formatUiText(text.stepNumber, {
                  current: String(step.id),
                  label: text.steps[step.key],
                })} `}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="sr-only text-[var(--muted-foreground)]">
        {formatUiText(text.stepNumber, {
          current: String(current),
          label: text.steps[currentDefinition.key],
        })}
      </p>
    </div>
  );
}
