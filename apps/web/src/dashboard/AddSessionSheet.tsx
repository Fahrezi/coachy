import { useEffect, useRef, useState, type ReactElement } from 'react';

import type { Plan, PlannedSession, PlannedTarget } from '@coach/shared';

import { addPlannedSession } from '../../../../packages/planner/src/index';
import type { AppServices } from '../app/services';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '../components/ui/sheet';
import { addDaysLocalDate } from '../onboarding/dates';
import { UI_TRANSLATION_EN } from '../ui/translation';
import { newSessionId } from './planEdit';

const TEXT = UI_TRANSLATION_EN.plan.addSheet;

const SLOT_OPTIONS: readonly { readonly value: PlannedSession['slot']; readonly label: string }[] =
  [
    { value: 'quality', label: TEXT.slotQuality },
    { value: 'long', label: TEXT.slotLong },
    { value: 'strength', label: TEXT.slotStrength },
  ];

type SessionField = 'date' | 'title' | 'kind' | 'distance' | 'pace';

export interface AddSessionSheetProps {
  readonly open: boolean;
  readonly plan: Plan;
  readonly weekNo: number;
  readonly todayLocalDate: string;
  readonly services: AppServices;
  readonly onClose: () => void;
  readonly onSave: (plan: Plan) => Promise<void> | void;
}

function defaultDate(plan: Plan, weekNo: number, todayLocalDate: string): string {
  const week = plan.weeks.find((candidate) => candidate.weekNo === weekNo);

  if (week === undefined) {
    return todayLocalDate;
  }

  const weekEnd = addDaysLocalDate(week.startDate, 6);

  return todayLocalDate !== '' && todayLocalDate >= week.startDate && todayLocalDate <= weekEnd
    ? todayLocalDate
    : week.startDate;
}

/** Add one future planned session to a week; the parent persists the returned plan version. */
export function AddSessionSheet({
  open,
  plan,
  weekNo,
  todayLocalDate,
  services,
  onClose,
  onSave,
}: AddSessionSheetProps): ReactElement {
  const [date, setDate] = useState(() => defaultDate(plan, weekNo, todayLocalDate));
  const [title, setTitle] = useState<string>(TEXT.defaultTitle);
  const [kind, setKind] = useState<string>(TEXT.defaultKind);
  const [slot, setSlot] = useState<PlannedSession['slot']>('quality');
  const [distanceKm, setDistanceKm] = useState('5');
  const [pace, setPace] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [invalidFields, setInvalidFields] = useState<readonly SessionField[]>([]);
  const dateRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const kindRef = useRef<HTMLInputElement>(null);
  const distanceRef = useRef<HTMLInputElement>(null);
  const paceRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDate(defaultDate(plan, weekNo, todayLocalDate));
    setTitle(TEXT.defaultTitle);
    setKind(TEXT.defaultKind);
    setSlot('quality');
    setDistanceKm('5');
    setPace('');
    setError(null);
    setInvalidFields([]);
  }, [plan, weekNo, todayLocalDate]);

  function focusField(field: SessionField | undefined): void {
    const refs: Record<SessionField, { readonly current: HTMLInputElement | null }> = {
      date: dateRef,
      title: titleRef,
      kind: kindRef,
      distance: distanceRef,
      pace: paceRef,
    };

    if (field !== undefined) {
      refs[field].current?.focus();
    }
  }

  function describedBy(field: SessionField): string | undefined {
    return invalidFields.includes(field) ? 'add-session-error' : undefined;
  }

  async function handleSave(): Promise<void> {
    if (saving) {
      return;
    }

    const trimmedTitle = title.trim();
    const trimmedKind = kind.trim();
    const distance = slot === 'strength' ? 0 : Number(distanceKm);
    const paceValue = slot === 'strength' || pace.trim() === '' ? null : Number(pace);
    const invalid: SessionField[] = [];

    if (trimmedTitle === '') {
      invalid.push('title');
    }
    if (trimmedKind === '') {
      invalid.push('kind');
    }
    if (!Number.isFinite(distance) || distance < 0) {
      invalid.push('distance');
    }
    if (paceValue !== null && (!Number.isFinite(paceValue) || paceValue < 1 || paceValue > 3600)) {
      invalid.push('pace');
    }

    if (invalid.length > 0) {
      setInvalidFields(invalid);
      setError(TEXT.error);
      focusField(invalid[0]);
      return;
    }

    const targets: readonly PlannedTarget[] =
      paceValue === null ? [] : [{ label: 'target', paceSecPerKm: Math.round(paceValue) }];

    setSaving(true);
    setError(null);
    setInvalidFields([]);

    try {
      const result = addPlannedSession({
        plan,
        weekNo,
        session: {
          id: newSessionId(services),
          date,
          slot,
          kind: trimmedKind,
          title: trimmedTitle,
          plannedDistanceM: Math.round(distance * 1000),
          targets,
          strengthTemplate: slot === 'strength' ? 'A' : null,
          templateSessionId: null,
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

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{TEXT.title}</SheetTitle>
          <SheetDescription>{TEXT.description}</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <Label htmlFor="add-session-slot">{TEXT.slotLabel}</Label>
            <select
              id="add-session-slot"
              value={slot}
              onChange={(event) => {
                setSlot(event.target.value as PlannedSession['slot']);
              }}
              className="min-h-11 w-full rounded-md border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-base text-[var(--foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            >
              {SLOT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="add-session-date">{TEXT.dateLabel}</Label>
            <Input
              ref={dateRef}
              id="add-session-date"
              type="date"
              value={date}
              aria-invalid={invalidFields.includes('date') || undefined}
              aria-describedby={describedBy('date')}
              onChange={(event) => {
                setDate(event.target.value);
              }}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="add-session-title">{TEXT.titleLabel}</Label>
            <Input
              ref={titleRef}
              id="add-session-title"
              value={title}
              aria-invalid={invalidFields.includes('title') || undefined}
              aria-describedby={describedBy('title')}
              onChange={(event) => {
                setTitle(event.target.value);
              }}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="add-session-kind">{TEXT.kindLabel}</Label>
            <Input
              ref={kindRef}
              id="add-session-kind"
              value={kind}
              aria-invalid={invalidFields.includes('kind') || undefined}
              aria-describedby={describedBy('kind')}
              onChange={(event) => {
                setKind(event.target.value);
              }}
            />
          </div>
          {slot === 'strength' ? null : (
            <>
              <div className="flex flex-col gap-2">
                <Label htmlFor="add-session-distance">{TEXT.distanceLabel}</Label>
                <Input
                  ref={distanceRef}
                  id="add-session-distance"
                  type="number"
                  min="0"
                  step="0.1"
                  value={distanceKm}
                  aria-invalid={invalidFields.includes('distance') || undefined}
                  aria-describedby={describedBy('distance')}
                  onChange={(event) => {
                    setDistanceKm(event.target.value);
                  }}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="add-session-pace">{TEXT.paceLabel}</Label>
                <Input
                  ref={paceRef}
                  id="add-session-pace"
                  type="number"
                  min="1"
                  step="1"
                  value={pace}
                  aria-invalid={invalidFields.includes('pace') || undefined}
                  aria-describedby={describedBy('pace')}
                  onChange={(event) => {
                    setPace(event.target.value);
                  }}
                />
              </div>
            </>
          )}
          {error === null ? null : (
            <p id="add-session-error" role="alert" className="text-sm text-[var(--danger)]">
              {error}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              className="focus-visible:outline-2 active:opacity-90 disabled:opacity-50"
              disabled={saving}
              onClick={() => {
                void handleSave();
              }}
            >
              {saving ? TEXT.saving : TEXT.save}
            </Button>
            <Button
              variant="secondary"
              className="focus-visible:outline-2 active:opacity-90 disabled:opacity-50"
              disabled={saving}
              onClick={onClose}
            >
              {TEXT.cancel}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
