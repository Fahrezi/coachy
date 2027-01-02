import { ChevronDown, Dumbbell, Footprints } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import type { Plan, PlannedSession } from '@coach/shared';

import { useDistanceUnits } from '../app/services';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '../components/ui/sheet';
import { formatDistanceKm, formatFriendlyDate } from '../ui/formatters';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';

/**
 * Home upcoming sessions: the next future planned sessions as a simple list. The front row
 * shows the next session with its Edit action; "See more" opens a bottom sheet with the full
 * upcoming list and an Edit action per row. Today and past sessions are excluded, and the whole
 * section hides when there is no future session.
 */
const TEXT = UI_TRANSLATION_EN;

export interface UpcomingSessionsProps {
  readonly plan: Plan | null;
  readonly todayLocalDate: string;
  readonly onEdit: (sessionId: string) => void;
}

function sortedUpcoming(plan: Plan, todayLocalDate: string): readonly PlannedSession[] {
  return plan.weeks
    .flatMap((week) => week.sessions)
    .filter((session) => session.date > todayLocalDate)
    .slice()
    .sort((left, right) =>
      left.date === right.date
        ? left.id.localeCompare(right.id)
        : left.date.localeCompare(right.date),
    );
}

function SessionRow({
  session,
  onEdit,
}: {
  readonly session: PlannedSession;
  readonly onEdit: () => void;
}): ReactElement {
  const units = useDistanceUnits();
  const isStrength = session.slot === 'strength';

  return (
    <Card asChild>
      <li className="flex items-center gap-3 p-4 text-[var(--color-text)]">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-option)] bg-[var(--color-primary-soft)] text-[var(--primary)]">
          {isStrength ? (
            <Dumbbell aria-hidden="true" className="h-6 w-6" />
          ) : (
            <Footprints aria-hidden="true" className="h-6 w-6" />
          )}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-[length:var(--font-size-hint)] text-[var(--muted-foreground)]">
            {formatFriendlyDate(session.date)}
          </p>
          <p className="text-[length:var(--font-size-body)] font-bold leading-snug text-[var(--foreground)]">
            {session.title}
          </p>
          {session.plannedDistanceM > 0 ? (
            <Badge
              variant="secondary"
              className="w-fit rounded-[var(--radius-option)] border-transparent bg-[var(--color-primary-soft)] font-bold tabular-nums text-[var(--primary)]"
            >
              {formatUiText(TEXT.dashboard.sessionDistance, {
                distance: formatDistanceKm(session.plannedDistanceM, units),
              })}
            </Badge>
          ) : null}
        </div>
        <Button variant="secondary" size="sm" onClick={onEdit} className="shrink-0">
          {TEXT.dashboard.upcomingEditAction}
        </Button>
      </li>
    </Card>
  );
}

export function UpcomingSessions({
  plan,
  todayLocalDate,
  onEdit,
}: UpcomingSessionsProps): ReactElement | null {
  const [open, setOpen] = useState(false);

  if (plan === null) {
    return null;
  }

  const upcoming = sortedUpcoming(plan, todayLocalDate);
  const next = upcoming[0];

  if (next === undefined) {
    return null;
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[length:var(--font-size-body)] font-bold leading-tight text-[var(--foreground)]">
        {TEXT.dashboard.upcomingHeading}
      </h2>
      <ul className="flex flex-col gap-2">
        <SessionRow
          session={next}
          onEdit={() => {
            onEdit(next.id);
          }}
        />
      </ul>
      <Button
        variant="secondary"
        size="sm"
        className="w-fit"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setOpen(true);
        }}
      >
        <ChevronDown aria-hidden="true" className="h-4 w-4" />
        {TEXT.dashboard.upcomingSeeMore}
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{TEXT.dashboard.upcomingSheetTitle}</SheetTitle>
            <SheetDescription>
              {TEXT.dashboard.upcomingSheetDescription}{' '}
              {formatUiText(TEXT.dashboard.upcomingCount, {
                count: String(upcoming.length),
              })}
            </SheetDescription>
          </SheetHeader>
          <ul className="flex flex-col gap-2">
            {upcoming.map((session) => (
              <SessionRow
                key={session.id}
                session={session}
                onEdit={() => {
                  setOpen(false);
                  onEdit(session.id);
                }}
              />
            ))}
          </ul>
        </SheetContent>
      </Sheet>
    </section>
  );
}
