import { useState, type ReactElement } from 'react';

import type { AdjustmentDiff, ValidationViolation } from '@coach/coach-engine';
import type { Adjustment } from '@coach/shared';

import type { AppServices } from '../app/services';
import { acceptAdjustment, rejectAdjustment, undoLastAccepted } from '../advice/engine';
import { adjustmentSummary, adjustmentTypeLabel } from '../advice/format';
import { EmptyLine } from '../ui/states';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';
import { DiffRows } from './DiffRows';

/**
 * The adjustments list with Accept / Reject / Undo and the diff view (REQ-F03-4, REQ-F03-5,
 * REQ-F03-6, REQ-F03-7, REQ-F03-10).
 *
 * Accept is only offered for a proposed adjustment that `validateAdjustment` accepts; when it is
 * blocked, the button is disabled and the text reason plus every violation code are shown.
 * A rejected adjustment writes no plan; Undo is offered for the most recent accepted adjustment
 * only and returns the restored diff. Every failure is said out loud (one translated line) and
 * nothing is logged, echoed or swallowed.
 */
const TEXT = UI_TRANSLATION_EN;

const PRIMARY_BUTTON_CLASS =
  'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-transparent bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] min-h-11 px-3 text-sm font-medium disabled:opacity-60 dark:bg-[var(--primary)]';
const SECONDARY_BUTTON_CLASS =
  'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-[var(--input)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] min-h-11 px-3 text-sm font-medium disabled:opacity-60 dark:bg-[var(--card)]';

type NoticeKind = 'accepted' | 'rejected' | 'undone' | 'violations' | 'failed' | 'undoUnavailable';

interface Notice {
  readonly kind: NoticeKind;
  /** The adjustment the notice belongs to; `null` for a section-level notice (undo). */
  readonly id: string | null;
  readonly violations?: readonly ValidationViolation[];
  readonly diff?: AdjustmentDiff;
}

function noticeText(notice: Notice): string {
  switch (notice.kind) {
    case 'accepted':
      return TEXT.engine.acceptedNotice;
    case 'rejected':
      return TEXT.engine.rejectedNotice;
    case 'undone':
      return TEXT.engine.undoneNotice;
    case 'violations':
      return TEXT.engine.violationsNotice;
    case 'undoUnavailable':
      return TEXT.engine.undoUnavailable;
    default:
      return TEXT.engine.actionFailed;
  }
}

export interface AdjustmentCardProps {
  readonly adjustment: Adjustment;
  readonly diff: AdjustmentDiff | null;
  readonly violations: readonly ValidationViolation[];
  readonly undoable: boolean;
  readonly busy: boolean;
  readonly notice: string | null;
  readonly onAccept?: () => void;
  readonly onReject?: () => void;
  readonly onUndo?: () => void;
}

export function AdjustmentCard({
  adjustment,
  diff,
  violations,
  undoable,
  busy,
  notice,
  onAccept,
  onReject,
  onUndo,
}: AdjustmentCardProps): ReactElement {
  const blocked = adjustment.status === 'proposed' && violations.length > 0;
  const blockedId = `adjustment-blocked-${adjustment.id}`;

  return (
    <li className="rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-[var(--shadow-card)] flex flex-col gap-2 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-base font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
          {adjustmentTypeLabel(adjustment.type)}
        </span>
        <span className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
          {TEXT.engine.statuses[adjustment.status]}
        </span>
      </div>
      <p className="text-base text-[var(--foreground)] dark:text-[var(--foreground)]">
        {adjustmentSummary(adjustment)}
      </p>
      {adjustment.ruleId === null ? null : (
        <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
          {formatUiText(TEXT.engine.rule, { ruleId: adjustment.ruleId })}
        </p>
      )}
      <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
        {adjustment.reason}
      </p>

      {violations.length > 0 ? (
        <div className="flex flex-col gap-1">
          <p
            id={blockedId}
            className="text-sm text-[var(--warning)] text-[var(--warning)]"
            role="alert"
          >
            {blocked ? TEXT.engine.acceptBlocked : TEXT.engine.violationsHeading}
          </p>
          <ul className="flex flex-col gap-1">
            {violations.map((violation) => (
              <li
                key={violation.code}
                className="text-sm text-[var(--warning)] text-[var(--warning)]"
              >
                {violation.code}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <DiffRows adjustment={adjustment} diff={diff} />

      {notice === null ? null : (
        <p
          role="status"
          className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]"
        >
          {notice}
        </p>
      )}

      {onAccept === undefined && onReject === undefined && onUndo === undefined ? null : (
        <div className="flex flex-wrap gap-2">
          {adjustment.status === 'proposed' && onAccept !== undefined ? (
            <button
              type="button"
              className={PRIMARY_BUTTON_CLASS}
              disabled={busy || blocked}
              aria-describedby={blocked ? blockedId : undefined}
              onClick={onAccept}
            >
              {TEXT.engine.accept}
            </button>
          ) : null}
          {adjustment.status === 'proposed' && onReject !== undefined ? (
            <button
              type="button"
              className={SECONDARY_BUTTON_CLASS}
              disabled={busy}
              onClick={onReject}
            >
              {TEXT.engine.reject}
            </button>
          ) : null}
          {undoable && onUndo !== undefined ? (
            <button
              type="button"
              className={SECONDARY_BUTTON_CLASS}
              disabled={busy}
              onClick={onUndo}
            >
              {TEXT.engine.undo}
            </button>
          ) : null}
        </div>
      )}
    </li>
  );
}

export interface AdjustmentsSectionProps {
  readonly services: AppServices;
  readonly heading: string;
  readonly adjustments: readonly Adjustment[];
  readonly diffs: ReadonlyMap<string, AdjustmentDiff>;
  readonly violations: ReadonlyMap<string, readonly ValidationViolation[]>;
  readonly undoableAdjustmentId: string | null;
  readonly emptyText: string;
  /** Called after any successful write so the screen reloads its snapshot. */
  readonly onChanged: () => void;
}

export function AdjustmentsSection({
  services,
  heading,
  adjustments,
  diffs,
  violations,
  undoableAdjustmentId,
  emptyText,
  onChanged,
}: AdjustmentsSectionProps): ReactElement {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  async function handleAccept(adjustment: Adjustment): Promise<void> {
    setBusyId(adjustment.id);
    setNotice(null);

    try {
      const result = await acceptAdjustment(services, adjustment);

      if (result.ok) {
        setNotice({ kind: 'accepted', id: adjustment.id });
        onChanged();
      } else {
        setNotice({ kind: 'violations', id: adjustment.id, violations: result.violations });
      }
    } catch {
      setNotice({ kind: 'failed', id: adjustment.id });
    } finally {
      setBusyId(null);
    }
  }

  async function handleReject(adjustment: Adjustment): Promise<void> {
    setBusyId(adjustment.id);
    setNotice(null);

    try {
      await rejectAdjustment(services, adjustment);
      setNotice({ kind: 'rejected', id: adjustment.id });
      onChanged();
    } catch {
      setNotice({ kind: 'failed', id: adjustment.id });
    } finally {
      setBusyId(null);
    }
  }

  async function handleUndo(): Promise<void> {
    setBusyId('undo');
    setNotice(null);

    try {
      const result = await undoLastAccepted(services);

      if (result.ok) {
        setNotice({ kind: 'undone', id: result.adjustment.id, diff: result.diff });
        onChanged();
      } else {
        setNotice({ kind: 'undoUnavailable', id: null });
      }
    } catch {
      setNotice({ kind: 'failed', id: null });
    } finally {
      setBusyId(null);
    }
  }

  const busy = busyId !== null;
  const sectionNotice = notice !== null && notice.id === null ? notice : null;

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-xl font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
        {heading}
      </h2>
      {sectionNotice === null ? null : (
        <p
          role="status"
          className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]"
        >
          {noticeText(sectionNotice)}
        </p>
      )}
      {adjustments.length === 0 ? (
        <EmptyLine text={emptyText} />
      ) : (
        <ul className="flex flex-col gap-3">
          {adjustments.map((adjustment) => {
            const cardNotice = notice !== null && notice.id === adjustment.id ? notice : null;
            const undoNotice =
              cardNotice !== null && cardNotice.kind === 'undone' && cardNotice.diff !== undefined;
            const effectiveViolations =
              cardNotice !== null &&
              cardNotice.kind === 'violations' &&
              cardNotice.violations !== undefined
                ? cardNotice.violations
                : (violations.get(adjustment.id) ?? []);

            return (
              <AdjustmentCard
                key={adjustment.id}
                adjustment={adjustment}
                diff={undoNotice ? (cardNotice?.diff ?? null) : (diffs.get(adjustment.id) ?? null)}
                violations={effectiveViolations}
                undoable={undoableAdjustmentId === adjustment.id}
                busy={busy}
                notice={cardNotice === null ? null : noticeText(cardNotice)}
                {...(adjustment.status === 'proposed'
                  ? {
                      onAccept: () => {
                        void handleAccept(adjustment);
                      },
                      onReject: () => {
                        void handleReject(adjustment);
                      },
                    }
                  : {})}
                {...(undoableAdjustmentId === adjustment.id
                  ? {
                      onUndo: () => {
                        void handleUndo();
                      },
                    }
                  : {})}
              />
            );
          })}
        </ul>
      )}
    </section>
  );
}
