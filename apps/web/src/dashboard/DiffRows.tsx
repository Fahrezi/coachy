import type { ReactElement } from 'react';

import type { AdjustmentDiff } from '@coach/coach-engine';
import type { Adjustment } from '@coach/shared';

import { diffRows, isDiffEmpty, type DiffRow } from '../advice/diff';
import { adjustmentParamRows, diffFieldLabel, formatDiffValue } from '../advice/format';
import { useDistanceUnits } from '../app/services';
import type { DistanceUnits } from '../ui/formatters';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';

/**
 * The shared "before → after" diff view (REQ-F03-6, REQ-F03-9).
 *
 * Renders the rows of an `AdjustmentDiff` — week volume rows and session field rows — as text
 * ("field: before → after"), never colour-only. A weights/sets-only strength change has no plan
 * fields: it renders the "no plan change (weights/sets only)" note plus its params instead.
 * Nothing here recomputes a plan; the diff comes from `applyAdjustment` or `diffPlans`.
 */
const TEXT = UI_TRANSLATION_EN;

export interface DiffRowsProps {
  readonly adjustment: Adjustment;
  readonly diff: AdjustmentDiff | null;
}

function rowValue(field: string, value: DiffRow['before'], units: DistanceUnits): string {
  return formatDiffValue(field, value, units);
}

function DiffRowItem({
  row,
  units,
}: {
  readonly row: DiffRow;
  readonly units: DistanceUnits;
}): ReactElement {
  const label =
    row.sessionId === null
      ? formatUiText(TEXT.engine.diffWeek, { week: String(row.weekNo) })
      : formatUiText(TEXT.engine.diffSession, { session: row.sessionId });

  return (
    <li className="rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-[var(--shadow-card)] flex flex-col gap-1 p-2">
      <span className="text-sm font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">
        {label}
      </span>
      {row.field === 'session' ? (
        <span className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
          {row.before === null ? TEXT.engine.sessionAdded : TEXT.engine.sessionRemoved}
        </span>
      ) : (
        <span className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
          {formatUiText(TEXT.engine.diffField, {
            field: diffFieldLabel(row.field),
            before: rowValue(row.field, row.before, units),
            after: rowValue(row.field, row.after, units),
          })}
        </span>
      )}
    </li>
  );
}

export function DiffRows({ adjustment, diff }: DiffRowsProps): ReactElement | null {
  const units = useDistanceUnits();

  if (diff === null) {
    return null;
  }

  if (isDiffEmpty(diff)) {
    const params = adjustmentParamRows(adjustment);

    return (
      <div className="flex flex-col gap-1">
        <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
          {TEXT.engine.noPlanChange}
        </p>
        {params.length === 0 ? null : (
          <>
            <p className="text-sm font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">
              {TEXT.engine.paramsHeading}
            </p>
            <ul className="flex flex-col gap-1">
              {params.map((param) => (
                <li
                  key={param.key}
                  className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]"
                >
                  {formatUiText(TEXT.engine.paramLine, { key: param.key, value: param.value })}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    );
  }

  const rows = diffRows(diff);

  return (
    <div className="flex flex-col gap-1">
      <p className="text-sm font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">
        {TEXT.engine.diffHeading}
      </p>
      <ul className="flex flex-col gap-1">
        {rows.map((row) => (
          <DiffRowItem key={row.key} row={row} units={units} />
        ))}
      </ul>
    </div>
  );
}
