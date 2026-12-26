import type { ReactElement } from 'react';

import type { Advice } from '@coach/shared';

import { ruleWhy, severityIcon, severityWord } from '../advice/format';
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
      <h2 className="text-xl font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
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
                className="rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-[var(--shadow-card)] flex flex-col gap-1 p-3"
              >
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">
                  <span aria-hidden="true">{severityIcon(record.severity)}</span>
                  <span>{severityWord(record.severity)}</span>
                  <span className="text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
                    {record.date}
                  </span>
                </p>
                <p className="text-base text-[var(--foreground)] dark:text-[var(--foreground)]">
                  {record.message}
                </p>
                {why === null ? null : (
                  <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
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
