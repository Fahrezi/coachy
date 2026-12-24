import type { ReactElement } from 'react';

import type { Template } from '@coach/shared';

import { weekdayLabel } from '../fitness/ProfileEditor';
import { formatNumber } from '../ui/formatters';
import { UI_TRANSLATION_EN, formatUiText } from '../ui/translation';

/** Template preview used by step 5 (REQ-F02-6): name, weeks, runs/week, phases, pattern. */
export function TemplatePreview({ template }: { readonly template: Template }): ReactElement {
  const text = UI_TRANSLATION_EN.onboarding.template;

  return (
    <section className="flex flex-col gap-2 rounded border border-slate-200 p-3 dark:border-slate-700">
      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
        {text.previewHeading}
      </h3>
      <dl className="flex flex-col gap-1 text-base">
        <dt className="font-medium text-slate-800 dark:text-slate-200">{text.nameLabel}</dt>{' '}
        <dd className="text-slate-900 dark:text-slate-100">{template.name}</dd>{' '}
        <dt className="font-medium text-slate-800 dark:text-slate-200">{text.weeksLabel}</dt>{' '}
        <dd className="text-slate-900 dark:text-slate-100">
          {formatUiText(text.weeksValue, {
            min: String(template.weeks.min),
            ideal: String(template.weeks.ideal),
            max: String(template.weeks.max),
          })}
        </dd>{' '}
        <dt className="font-medium text-slate-800 dark:text-slate-200">{text.runsPerWeekLabel}</dt>{' '}
        <dd className="text-slate-900 dark:text-slate-100">{String(template.runsPerWeek)}</dd>{' '}
        <dt className="font-medium text-slate-800 dark:text-slate-200">{text.phasesLabel}</dt>{' '}
        <dd className="text-slate-900 dark:text-slate-100">
          <ul className="flex flex-wrap gap-2">
            {template.phases.map((phase) => (
              <li key={phase.name}>
                {formatUiText(text.phaseValue, {
                  name: phase.name,
                  percent: formatNumber(phase.fraction * 100, 1),
                })}
              </li>
            ))}
          </ul>
        </dd>{' '}
        <dt className="font-medium text-slate-800 dark:text-slate-200">{text.weekPatternLabel}</dt>{' '}
        <dd className="text-slate-900 dark:text-slate-100">
          <ul className="flex flex-col gap-1">
            <li>
              {text.qualityDayLabel}: {weekdayLabel(template.weekPattern.quality)}
            </li>
            <li>
              {text.longDayLabel}: {weekdayLabel(template.weekPattern.long)}
            </li>
            <li>
              {text.strengthDaysLabel}:{' '}
              {template.weekPattern.strength.length === 0
                ? UI_TRANSLATION_EN.fitness.notSet
                : template.weekPattern.strength.map((day) => weekdayLabel(day)).join(', ')}
            </li>
          </ul>
        </dd>{' '}
        <dt className="font-medium text-slate-800 dark:text-slate-200">{text.sessionCountLabel}</dt>{' '}
        <dd className="text-slate-900 dark:text-slate-100">{String(template.sessions.length)}</dd>
      </dl>
    </section>
  );
}
