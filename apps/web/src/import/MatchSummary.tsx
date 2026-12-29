import type { ReactElement } from 'react';

import type { SessionMatch, SessionStatus } from './match';

/**
 * The derived status of every planned session (REQ-F04-7).
 *
 * One row per session, rendered as **text**: the local date, the session title, the status word
 * (`Done`, `Partial`, `Missed`, `Planned` for `pending`), the planned distance and — when the
 * session plans a distance — the matched distance and the completion percentage. Nothing here is
 * a link, a table or a fixed pixel width: the rows are a fluid list so 375 px works, and the
 * session title is untrusted free text that is rendered as text, never as markup.
 *
 * The component is presentational: it derives nothing and stores nothing. `matchActivities` owns
 * the judgement, and no status is ever written back to the plan (DR-75 item 4).
 */

export interface MatchSummaryProps {
  matches: readonly SessionMatch[];
}

const METERS_PER_KM = 1000;

/** The four user-visible status words; `pending` reads `Planned` in the UI. */
const STATUS_LABELS: Readonly<Record<SessionStatus, string>> = {
  done: 'Done',
  partial: 'Partial',
  missed: 'Missed',
  pending: 'Planned',
};

const EMPTY_MESSAGE = 'No planned sessions to match yet.';

export function MatchSummary({ matches }: MatchSummaryProps): ReactElement {
  if (matches.length === 0) {
    return <p className="text-sm text-[var(--muted-foreground)]">{EMPTY_MESSAGE}</p>;
  }

  return (
    <ul className="flex flex-col gap-1 text-sm text-[var(--muted-foreground)]">
      {matches.map((match) => (
        <li
          key={match.plannedSessionId}
          className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between"
        >
          <span className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-[var(--foreground)]">{match.title}</span>
            <span className="text-xs text-[var(--muted-foreground)]">{match.date}</span>
          </span>
          <span className="text-[var(--muted-foreground)]">{detailText(match)}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * `Done, 10.00 km planned, 7.00 km matched (70%)`.
 *
 * The matched distance and the percentage come from the ratio, so the row can never disagree with
 * the status it is shown beside. The percentage is floored: a 69.99 % session is `Partial` and is
 * labelled `69%`, never rounded up into the `done` band.
 */
function detailText(match: SessionMatch): string {
  const parts = [STATUS_LABELS[match.status], `${formatKm(match.plannedDistanceM)} km planned`];

  if (match.ratio !== null) {
    parts.push(`${formatKm(Math.round(match.ratio * match.plannedDistanceM))} km matched`);
    parts.push(`(${String(Math.floor(match.ratio * 100))}%)`);
  }

  return parts.join(', ');
}

/** Units are formatted here and only here (AGENTS.md): the model keeps meters. */
function formatKm(meters: number): string {
  return (meters / METERS_PER_KM).toFixed(2);
}
