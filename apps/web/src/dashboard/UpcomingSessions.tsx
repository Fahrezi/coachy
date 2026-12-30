import { CalendarClock, ChevronDown, Dumbbell, Footprints } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import type { Plan, PlannedSession } from '@coach/shared';

import { useDistanceUnits } from '../app/services';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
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
 * Home upcoming sessions: the next future planned sessions as a stacked card. The front card
 * shows the next session with its Edit action; "See more" spreads the stack to a bottom sheet
 * with the full upcoming list and an Edit action per row. Today and past sessions are excluded,
 * and the whole section hides when there is no future session.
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
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] p-4 text-[var(--card-foreground)] shadow-[var(--shadow-card)]">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span className="mt-0.5 rounded-full bg-[var(--accent)] p-1.5 text-[var(--accent-foreground)]">
          {isStrength ? (
            <Dumbbell aria-hidden="true" className="h-4 w-4" />
          ) : (
            <Footprints aria-hidden="true" className="h-4 w-4" />
          )}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-sm text-[var(--muted-foreground)]">
            {formatFriendlyDate(session.date)}
          </p>
          <p className="text-base font-semibold text-[var(--foreground)]">{session.title}</p>
          <Badge variant="outline" className="w-fit tabular-nums">
            {formatUiText(TEXT.dashboard.sessionDistance, {
              distance: formatDistanceKm(session.plannedDistanceM, units),
            })}
          </Badge>
        </div>
      </div>
      <Button variant="secondary" size="sm" onClick={onEdit}>
        {TEXT.dashboard.upcomingEditAction}
      </Button>
    </li>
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

  const hasStack = upcoming.length > 1;

  return (
    <section className="flex flex-col gap-2">
      <h2 className="flex items-center gap-2 text-xl font-semibold text-[var(--foreground)]">
        <CalendarClock aria-hidden="true" className="h-5 w-5 text-[var(--primary-strong)]" />
        {TEXT.dashboard.upcomingHeading}
      </h2>
      <div className="relative">
        {hasStack ? (
          <div
            aria-hidden="true"
            className="absolute inset-x-3 top-2 h-full rounded-[var(--radius)] border border-[var(--border)] bg-[var(--muted)]"
          />
        ) : null}
        {hasStack ? (
          <div
            aria-hidden="true"
            className="absolute inset-x-6 top-4 h-full rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)]"
          />
        ) : null}
        <ul className="relative flex flex-col gap-2">
          <SessionRow
            session={next}
            onEdit={() => {
              onEdit(next.id);
            }}
          />
        </ul>
      </div>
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
