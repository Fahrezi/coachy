import type { ReactElement } from 'react';

import { cn } from '../lib/utils';
import { UI_TRANSLATION_EN, formatUiText } from '../ui/translation';
import { ONBOARDING_STEPS, type OnboardingStepId } from './types';

/**
 * The top-of-viewport step pagination (REQ-F02-1, REQ-F02-12).
 *
 * Every step is named in text and the current step carries `aria-current="step"` plus the
 * text "Step N of 6: label" line. The indicators are stacked like a pile of pills: completed
 * steps sit behind in the accent surface, the current step sits on top, wider and in the
 * primary signal. Meaning never relies on color alone.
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
    <div className="flex flex-col items-center gap-1.5">
      <ol
        aria-label={text.stepIndicatorLabel}
        className="flex items-center justify-center -space-x-2"
      >
        {ONBOARDING_STEPS.map((step) => {
          const isCurrent = step.id === current;
          const isDone = step.id < current;

          return (
            <li
              key={step.id}
              aria-current={isCurrent ? 'step' : undefined}
              className={cn(
                'relative flex h-9 w-9 items-center justify-center rounded-full border text-xs font-semibold tabular-nums',
                isCurrent
                  ? 'z-20 h-10 w-16 border-[var(--primary-strong)] bg-[var(--primary)] text-[var(--primary-foreground)] shadow-[var(--glass-hi)]'
                  : isDone
                    ? 'z-10 border-[var(--border)] bg-[var(--accent)] text-[var(--accent-foreground)]'
                    : 'border-[var(--border)] bg-[var(--card)] text-[var(--muted-foreground)]',
              )}
            >
              <span aria-hidden="true">{step.id}.</span>{' '}
              {isCurrent ? (
                <span aria-hidden="true" className="text-[11px] font-medium">
                  {step.id}
                </span>
              ) : null}{' '}
              <span className="sr-only">{text.steps[step.key]}</span>{' '}
            </li>
          );
        })}
      </ol>
      <p className="text-xs font-medium text-[var(--muted-foreground)]">
        {formatUiText(text.stepNumber, {
          current: String(current),
          label: text.steps[currentDefinition.key],
        })}
      </p>
    </div>
  );
}
