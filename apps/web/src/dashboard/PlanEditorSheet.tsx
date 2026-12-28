import { useEffect, useState, type ReactElement } from 'react';

import type { Plan, PlannedSession } from '@coach/shared';

import {
  canEditSession,
  deletePlannedSession,
  movePlannedSession,
  updatePlannedSession,
} from '../../../../packages/planner/src/index';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '../components/ui/sheet';
import { UI_TRANSLATION_EN } from '../ui/translation';

const TEXT = UI_TRANSLATION_EN.plan.editor;

export interface PlanEditorSheetProps {
  readonly open: boolean;
  readonly plan: Plan;
  readonly session: PlannedSession;
  readonly todayLocalDate: string;
  readonly onClose: () => void;
  readonly onSave: (plan: Plan) => Promise<void> | void;
}

function weekContaining(plan: Plan, date: string): number | null {
  return plan.weeks.find((week) => date >= week.startDate && date <= addDays(week.startDate, 6))?.weekNo ?? null;
}

function addDays(localDate: string, days: number): string {
  const shifted = new Date(
    Date.UTC(
      Number(localDate.slice(0, 4)),
      Number(localDate.slice(5, 7)) - 1,
      Number(localDate.slice(8, 10)) + days,
    ),
  );
  return [
    String(shifted.getUTCFullYear()).padStart(4, '0'),
    String(shifted.getUTCMonth() + 1).padStart(2, '0'),
    String(shifted.getUTCDate()).padStart(2, '0'),
  ].join('-');
}

/** Edit or delete a future planned session; parent persists the returned plan version. */
export function PlanEditorSheet({
  open,
  plan,
  session,
  todayLocalDate,
  onClose,
  onSave,
}: PlanEditorSheetProps): ReactElement {
  const [date, setDate] = useState(session.date);
  const [title, setTitle] = useState(session.title);
  const [kind, setKind] = useState(session.kind);
  const [distanceKm, setDistanceKm] = useState(String(session.plannedDistanceM / 1000));
  const [pace, setPace] = useState(String(session.targets.find((t) => t.paceSecPerKm !== null)?.paceSecPerKm ?? ''));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDate(session.date);
    setTitle(session.title);
    setKind(session.kind);
    setDistanceKm(String(session.plannedDistanceM / 1000));
    setPace(String(session.targets.find((t) => t.paceSecPerKm !== null)?.paceSecPerKm ?? ''));
    setError(null);
  }, [session]);

  const editable = canEditSession(session, todayLocalDate);

  async function handleSave(): Promise<void> {
    if (!editable) {
      setError(TEXT.error);
      return;
    }

    const distance = Number(distanceKm);
    const paceValue = pace.trim() === '' ? null : Number(pace);

    if (
      !Number.isFinite(distance) ||
      distance < 0 ||
      (paceValue !== null && (!Number.isFinite(paceValue) || paceValue < 1 || paceValue > 3600))
    ) {
      setError(TEXT.error);
      return;
    }

    setSaving(true);
    setError(null);

    try {
      let nextPlan = plan;
      let targetWeekNo = session.weekNo;

      if (date !== session.date) {
        const targetWeek = weekContaining(plan, date);

        if (targetWeek === null) {
          setError(TEXT.error);
          setSaving(false);
          return;
        }

        if (targetWeek !== session.weekNo) {
          nextPlan = movePlannedSession({
            plan: nextPlan,
            weekNo: session.weekNo,
            sessionId: session.id,
            toDate: date,
            todayLocalDate,
          }).plan;
          targetWeekNo = targetWeek;
        }
      }

      const targets =
        paceValue === null
          ? session.targets
          : session.targets.length === 0
            ? [{ label: 'pace', paceSecPerKm: Math.round(paceValue) }]
            : session.targets.map((target, index) =>
                index === 0 ? { ...target, paceSecPerKm: Math.round(paceValue) } : target,
              );

      const result = updatePlannedSession({
        plan: nextPlan,
        weekNo: targetWeekNo,
        sessionId: session.id,
        patch: {
          ...(date === session.date ? {} : { date }),
          title,
          kind,
          plannedDistanceM: Math.round(distance * 1000),
          targets,
        },
        todayLocalDate,
      });

      await onSave(result.plan);
      onClose();
    } catch {
      setError(TEXT.error);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(): Promise<void> {
    if (!editable) {
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const result = deletePlannedSession({
        plan,
        weekNo: session.weekNo,
        sessionId: session.id,
        todayLocalDate,
      });
      await onSave(result.plan);
      onClose();
    } catch {
      setError(TEXT.deleteError);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{TEXT.title}</SheetTitle>
          <SheetDescription>{editable ? TEXT.description : TEXT.pastLocked}</SheetDescription>
        </SheetHeader>
        {editable ? (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor="plan-editor-date">{TEXT.dateLabel}</Label>
              <Input id="plan-editor-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="plan-editor-title">{TEXT.titleLabel}</Label>
              <Input id="plan-editor-title" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="plan-editor-kind">{TEXT.kindLabel}</Label>
              <Input id="plan-editor-kind" value={kind} onChange={(e) => setKind(e.target.value)} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="plan-editor-distance">{TEXT.distanceLabel}</Label>
              <Input id="plan-editor-distance" type="number" min="0" step="0.1" value={distanceKm} onChange={(e) => setDistanceKm(e.target.value)} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="plan-editor-pace">{TEXT.paceLabel}</Label>
              <Input id="plan-editor-pace" type="number" min="1" step="1" value={pace} onChange={(e) => setPace(e.target.value)} />
            </div>
            {error === null ? null : <p role="alert" className="text-sm text-[var(--danger)]">{error}</p>}
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => void handleSave()} disabled={saving}>{saving ? TEXT.saving : TEXT.save}</Button>
              <Button variant="secondary" onClick={onClose} disabled={saving}>{TEXT.cancel}</Button>
              <Button variant="destructive" onClick={() => void handleDelete()} disabled={saving}>{TEXT.delete}</Button>
            </div>
          </div>
        ) : (
          <Button variant="secondary" onClick={onClose}>{TEXT.cancel}</Button>
        )}
      </SheetContent>
    </Sheet>
  );
}
