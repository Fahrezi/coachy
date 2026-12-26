import type { ReactElement } from 'react';

import type { Advice } from '@coach/shared';

import type { AppServices } from '../app/services';
import { ruleWhy, severityIcon, severityWord } from '../advice/format';
import { EmptyLine, ErrorLine, LoadingLine } from '../ui/states';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';
import { AdjustmentsSection } from './AdjustmentsSection';
import { useDashboard } from './useDashboard';
import type { DashboardSnapshot } from './snapshot';

/**
 * The Advice tab body (REQ-F03-7): every stored advice record newest first, grouped by date, each
 * with its severity (word + icon, never colour alone), the message, the rule id and the rule's
 * plain-English `why` read from the engine's `RULES` registry, plus the linked session or
 * activity title when the record names one. Below it, every proposed / accepted / rejected
 * adjustment with Accept / Reject / Undo and its diff.
 *
 * An unknown `ruleId` renders the message without a `why` (no crash). An empty state explains
 * that advice appears after sessions and reviews are recorded.
 */
const TEXT = UI_TRANSLATION_EN;

interface AdviceGroup {
  readonly date: string;
  readonly records: Advice[];
}

function groupByDate(advice: readonly Advice[]): AdviceGroup[] {
  const groups: AdviceGroup[] = [];

  for (const record of advice) {
    const last = groups[groups.length - 1];

    if (last !== undefined && last.date === record.date) {
      last.records.push(record);
    } else {
      groups.push({ date: record.date, records: [record] });
    }
  }

  return groups;
}

function AdviceItem({
  record,
  snapshot,
}: {
  readonly record: Advice;
  readonly snapshot: DashboardSnapshot;
}): ReactElement {
  const why = ruleWhy(record.ruleId);
  const sessionTitle =
    record.plannedSessionId === null
      ? null
      : (snapshot.sessionTitles.get(record.plannedSessionId) ?? null);
  const activityLabel =
    record.activityId === null ? null : (snapshot.activityLabels.get(record.activityId) ?? null);

  return (
    <li className="rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-[var(--shadow-card)] flex flex-col gap-1 p-3">
      <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">
        <span aria-hidden="true">{severityIcon(record.severity)}</span>
        <span>{severityWord(record.severity)}</span>
      </p>
      <p className="text-base text-[var(--foreground)] dark:text-[var(--foreground)]">
        {record.message}
      </p>
      {record.ruleId === null ? null : (
        <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
          {formatUiText(TEXT.engine.rule, { ruleId: record.ruleId })}
        </p>
      )}
      {why === null ? null : (
        <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
          {formatUiText(TEXT.engine.why, { why })}
        </p>
      )}
      {sessionTitle === null ? null : (
        <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
          {formatUiText(TEXT.advice.sessionLink, { title: sessionTitle })}
        </p>
      )}
      {activityLabel === null ? null : (
        <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
          {formatUiText(TEXT.advice.activityLink, { label: activityLabel })}
        </p>
      )}
    </li>
  );
}

export interface AdviceScreenProps {
  readonly services: AppServices;
}

export function AdviceScreen({ services }: AdviceScreenProps): ReactElement {
  const { status, snapshot, reload } = useDashboard(services);

  if (status === 'loading') {
    return <LoadingLine />;
  }

  if (status === 'error' || snapshot === null) {
    return <ErrorLine onRetry={reload} />;
  }

  const groups = groupByDate(snapshot.advice);

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-2">
        <h2 className="text-xl font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
          {TEXT.advice.listHeading}
        </h2>
        {snapshot.engineFailed ? (
          <ErrorLine text={TEXT.advice.engineError} onRetry={reload} />
        ) : groups.length === 0 ? (
          <EmptyLine
            text={snapshot.engineReady ? TEXT.advice.empty : TEXT.advice.emptyOnboarding}
          />
        ) : (
          groups.map((group) => (
            <section key={group.date} className="flex flex-col gap-2">
              <h3 className="text-base font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">
                {formatUiText(TEXT.advice.dateGroup, { date: group.date })}
              </h3>
              <ul className="flex flex-col gap-2">
                {group.records.map((record) => (
                  <AdviceItem key={record.id} record={record} snapshot={snapshot} />
                ))}
              </ul>
            </section>
          ))
        )}
      </section>

      <AdjustmentsSection
        services={services}
        heading={TEXT.advice.adjustmentsHeading}
        adjustments={snapshot.adjustments}
        diffs={snapshot.diffs}
        violations={snapshot.violations}
        undoableAdjustmentId={snapshot.undoableAdjustmentId}
        emptyText={TEXT.advice.adjustmentsEmpty}
        onChanged={reload}
      />
    </div>
  );
}
