import type { ReactElement } from 'react';

import type { Template } from '@coach/shared';

import { Card } from '../components/ui/card';
import { weekdayLabel } from '../fitness/ProfileEditor';
import { formatNumber } from '../ui/formatters';
import { UI_TRANSLATION_EN, formatUiText } from '../ui/translation';

const LABEL_CLASS =
  'text-[length:var(--font-size-label)] font-bold leading-none text-[var(--foreground)]';
const VALUE_CLASS = 'text-[length:var(--font-size-body)] text-[var(--color-text)]';
const ROW_CLASS = 'flex flex-col gap-1.5';

/** Template preview used by step 5 (REQ-F02-6): name, weeks, runs/week, phases, pattern. */
export function TemplatePreview({ template }: { readonly template: Template }): ReactElement {
  const text = UI_TRANSLATION_EN.onboarding.template;

  return (
    <Card asChild>
      <section className="flex flex-col gap-4 p-4">
        <h3 className="text-[length:var(--font-size-body)] font-bold leading-tight text-[var(--foreground)]">
          {text.previewHeading}
        </h3>{' '}
        <dl className="flex flex-col gap-3">
          <div className={ROW_CLASS}>
            <dt className={LABEL_CLASS}>{text.nameLabel}</dt>{' '}
            <dd className={VALUE_CLASS}>{template.name}</dd>
          </div>{' '}
          <div className={ROW_CLASS}>
            <dt className={LABEL_CLASS}>{text.weeksLabel}</dt>{' '}
            <dd className={VALUE_CLASS}>
              {formatUiText(text.weeksValue, {
                min: String(template.weeks.min),
                ideal: String(template.weeks.ideal),
                max: String(template.weeks.max),
              })}
            </dd>
          </div>{' '}
          <div className={ROW_CLASS}>
            <dt className={LABEL_CLASS}>{text.runsPerWeekLabel}</dt>{' '}
            <dd className={VALUE_CLASS}>{String(template.runsPerWeek)}</dd>
          </div>{' '}
          <div className={ROW_CLASS}>
            <dt className={LABEL_CLASS}>{text.phasesLabel}</dt>{' '}
            <dd className={VALUE_CLASS}>
              <ul className="flex flex-wrap gap-x-3 gap-y-1">
                {template.phases.map((phase) => (
                  <li key={phase.name}>
                    {formatUiText(text.phaseValue, {
                      name: phase.name,
                      percent: formatNumber(phase.fraction * 100, 1),
                    })}{' '}
                  </li>
                ))}
              </ul>
            </dd>
          </div>{' '}
          <div className={ROW_CLASS}>
            <dt className={LABEL_CLASS}>{text.weekPatternLabel}</dt>{' '}
            <dd className={VALUE_CLASS}>
              <ul className="flex flex-col gap-1">
                <li>
                  {text.qualityDayLabel}: {weekdayLabel(template.weekPattern.quality)}{' '}
                </li>
                <li>
                  {text.longDayLabel}: {weekdayLabel(template.weekPattern.long)}{' '}
                </li>
                <li>
                  {text.strengthDaysLabel}:{' '}
                  {template.weekPattern.strength.length === 0
                    ? UI_TRANSLATION_EN.fitness.notSet
                    : template.weekPattern.strength.map((day) => weekdayLabel(day)).join(', ')}
                </li>
              </ul>
            </dd>
          </div>{' '}
          <div className={ROW_CLASS}>
            <dt className={LABEL_CLASS}>{text.sessionCountLabel}</dt>{' '}
            <dd className={VALUE_CLASS}>{String(template.sessions.length)}</dd>
          </div>
        </dl>
      </section>
    </Card>
  );
}
