import type { ReactElement } from 'react';

import { Button } from '../components/ui/button';
import { Progress } from '../components/ui/progress';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';
import type { PlanUpdateStepId } from './types';

const STEP_KEYS = ['goal', 'condition', 'requirements', 'review'] as const;

export interface WizardProgressProps {
  readonly step: PlanUpdateStepId;
  readonly onSelect?: (step: PlanUpdateStepId) => void;
}

export function WizardProgress({ step, onSelect }: WizardProgressProps): ReactElement {
  const text = UI_TRANSLATION_EN.planUpdate;
  const label = text.steps[STEP_KEYS[step - 1] ?? 'goal'];

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium text-[var(--foreground)]">
        {formatUiText(text.stepIndicator, { current: String(step), label })}
      </p>
      <Progress
        value={step * 25}
        className="active:opacity-90 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        aria-label={text.progressLabel}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={step * 25}
      />
      {onSelect === undefined ? null : (
        <ol className="flex flex-wrap gap-1" aria-label={text.progressLabel}>
          {STEP_KEYS.map((key, index) => {
            const target = (index + 1) as PlanUpdateStepId;
            return (
              <li key={key}>
                <Button
                  variant={target === step ? 'default' : 'secondary'}
                  size="sm"
                  aria-current={target === step ? 'step' : undefined}
                  onClick={() => { onSelect(target); }}
                >
                  {text.steps[key]}
                </Button>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
