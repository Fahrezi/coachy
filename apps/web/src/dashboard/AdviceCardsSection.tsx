import { CalendarDays, Lightbulb } from 'lucide-react';
import type { ReactElement } from 'react';

import type { Advice } from '@coach/shared';

import { ruleWhy, severityIcon, severityWord } from '../advice/format';
import { Badge } from '../components/ui/badge';
import { EmptyLine, ErrorLine } from '../ui/states';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';

/**
 * The Home advice cards (REQ-F03-6 c): the most recent advice records (max 5), each with its
 * severity as a word plus an icon, the message and the rule's plain-English `why` expanded.
 *
 * A `ruleId` the registry does not know renders the message without a `why` (no crash). An
 * engine failure shows the translated error line with Retry instead of an empty list.
 */
const TEXT = UI_TRANSLATION_EN;
export const MAX_HOME_ADVICE_CARDS = 5;

const SEVERITY_TONE: Readonly<Record<Advice['severity'], string>> = {
  info: 'border-[var(--border)] bg-[var(--muted)] text-[var(--muted-foreground)]',
  warn: 'border-[var(--warning-border)] bg-[var(--warning-surface)] text-[var(--warning)]',
  alert: 'border-[var(--danger-border)] bg-[var(--danger-surface)] text-[var(--danger)]',
};

export interface AdviceCardsSectionProps {
  /** Every stored advice record, newest first. */
  readonly advice: readonly Advice[];
  readonly engineFailed: boolean;
  readonly engineReady: boolean;
  readonly onRetry: () => void;
}

export function AdviceCardsSection({
  advice,
  engineFailed,
  engineReady,
  onRetry,
}: AdviceCardsSectionProps): ReactElement {
  const cards = advice.slice(0, MAX_HOME_ADVICE_CARDS);

  return (
    <section className="flex flex-col gap-2">
      <h2 className="flex items-center gap-2 text-xl font-semibold text-[var(--foreground)]">
        <Lightbulb aria-hidden="true" className="h-5 w-5 text-[var(--primary-strong)]" />
        {TEXT.dashboard.adviceHeading}
      </h2>
      {engineFailed ? (
        <ErrorLine text={TEXT.dashboard.engineError} onRetry={onRetry} />
      ) : cards.length === 0 ? (
        <EmptyLine
          text={engineReady ? TEXT.dashboard.adviceEmpty : TEXT.dashboard.adviceEmptyOnboarding}
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {cards.map((record) => {
            const why = ruleWhy(record.ruleId);

            return (
              <li
                key={record.id}
                className="flex flex-col gap-2 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] p-4 text-[var(--card-foreground)] shadow-[var(--shadow-card)]"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className={SEVERITY_TONE[record.severity]}>
                    <span aria-hidden="true">{severityIcon(record.severity)}</span>
                    <span>{severityWord(record.severity)}</span>
                  </Badge>
                  <Badge variant="secondary" className="gap-1 tabular-nums">
                    <CalendarDays aria-hidden="true" className="h-3.5 w-3.5" />
                    <span>{formatUiText(TEXT.dashboard.adviceDate, { date: record.date })}</span>
                  </Badge>
                </div>
                <p className="text-base text-[var(--foreground)]">{record.message}</p>
                {why === null ? null : (
                  <p className="border-t border-[var(--border)] pt-2 text-sm text-[var(--muted-foreground)]">
                    {formatUiText(TEXT.engine.why, { why })}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
