import { ClipboardCheck } from 'lucide-react';
import { useEffect, useState, type ReactElement } from 'react';

import { stripControlChars, type Plan, type PlannedSession } from '@coach/shared';

import { Badge } from '../components/ui/badge';
import { Card } from '../components/ui/card';

import { countPendingReviews, derivePendingReviews, type PendingReview } from './pending';
import { useOptionalReviewServices, type ReviewServices } from './services';
import { FollowUpCard } from './strength/FollowUpCard';
import { REVIEW_UI_EN, formatReviewUi } from './translation';

/**
 * The Home "Review: <session title>" card with its pending badge (REQ-F01-6, Review §4, DR-84).
 *
 * The card is the reminder: one entry per pending session, the pending badge as text (never
 * colour-only), a `late` label rendered as a word, and a plain link into the review screen with
 * `?review=<plannedSessionId>` (run) or `?strength=<plannedSessionId>` (strength). The session
 * title is untrusted text: control characters are stripped, it is capped and it is rendered as
 * React text, never as markup.
 *
 * The services come from the explicit `services` prop or, failing that, from the
 * `ReviewServicesProvider` above it. Neither is a wiring error and **throws**: the card never
 * builds a store, a clock or a zone itself. Read failures show nothing at all — no invented
 * review, no echoed storage error, no log. A successful read with nothing pending shows the honest
 * empty line. The title asks for a review only; it never says a session was missed.
 *
 * The clock is read through the injected seam (`now`), so the derivation stays deterministic.
 */
export interface HomeReviewCardsProps {
  /** Injected services; the `ReviewServicesProvider` value is used when the prop is omitted. */
  readonly services?: ReviewServices;
}

/** Longest rendered session title (the plan's own bound, applied again for display). */
const MAX_TITLE_LENGTH = 200;

const REVIEWS_PATH = '/reviews';
const RUN_QUERY_PARAMETER = 'review';
const STRENGTH_QUERY_PARAMETER = 'strength';

/**
 * The three honest states of the card: still reading (render nothing), unreadable (say so without
 * echoing the error) and ready (the pending list, which may be empty).
 */
type PendingState =
  | { readonly status: 'reading' }
  | { readonly status: 'unavailable' }
  | { readonly status: 'ready'; readonly pending: readonly PendingReview[] };

export function HomeReviewCards({ services }: HomeReviewCardsProps = {}): ReactElement | null {
  const provided = useOptionalReviewServices();
  const resolved = services ?? provided;

  if (resolved === null) {
    throw new Error(
      'HomeReviewCards needs ReviewServices: pass the `services` prop or render it inside a ReviewServicesProvider',
    );
  }

  return (
    <>
      <PendingReviewCards services={resolved} />
      <FollowUpCard services={resolved} />
    </>
  );
}

function PendingReviewCards({ services }: { services: ReviewServices }): ReactElement | null {
  const { store, now, timeZone } = services;
  const [state, setState] = useState<PendingState>({ status: 'reading' });

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const [plans, runReviews, strengthReviews] = await Promise.all([
          store.listPlans(),
          store.listRunReviews(),
          store.listStrengthReviews(),
        ]);

        const derived = derivePendingReviews({
          sessions: collectSessions(plans),
          runReviews,
          strengthReviews,
          now: now(),
          timeZone,
        });

        if (!cancelled) {
          setState({ status: 'ready', pending: derived });
        }
      } catch {
        // A store that cannot be read is said out loud in one honest line; the error itself is
        // never echoed and nothing is logged.
        if (!cancelled) {
          setState({ status: 'unavailable' });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // The store and the zone are the triggers; the clock is read through the seam's function, so a
    // fresh function identity must not re-trigger the read.
  }, [store, timeZone]);

  if (state.status === 'reading') {
    return null;
  }

  if (state.status === 'unavailable') {
    return (
      <section className="flex flex-col gap-2">
        <p className="text-base text-[var(--muted-foreground)]">
          {REVIEW_UI_EN.homeCard.unavailable}
        </p>
      </section>
    );
  }

  const { pending } = state;

  if (pending.length === 0) {
    return (
      <section className="flex flex-col gap-2">
        <p className="text-base text-[var(--muted-foreground)]">{REVIEW_UI_EN.homeCard.empty}</p>
      </section>
    );
  }

  const badge = formatReviewUi(REVIEW_UI_EN.homeCard.pendingBadge, {
    count: String(countPendingReviews(pending)),
  });

  return (
    <section className="flex flex-col gap-2">
      <Badge variant="outline" className="w-fit gap-1.5 py-1">
        <ClipboardCheck aria-hidden="true" className="h-4 w-4 text-[var(--primary-strong)]" />
        <span>{badge}</span>
      </Badge>
      <ul className="flex flex-col gap-2">
        {pending.map((review) => (
          <li key={review.plannedSessionId}>
            <Card asChild className="transition-colors hover:bg-[var(--muted)] active:opacity-90">
              <a
                className="flex min-h-11 flex-col gap-1 p-4 text-[var(--foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
                href={reviewHref(review)}
              >
                <span className="flex items-center gap-2 text-base font-semibold">
                  <ClipboardCheck
                    aria-hidden="true"
                    className="h-4 w-4 text-[var(--primary-strong)]"
                  />
                  <span>
                    {formatReviewUi(REVIEW_UI_EN.homeCard.title, {
                      title: displayTitle(review.title),
                    })}
                  </span>
                </span>
                {review.isLate ? (
                  <Badge variant="outline" className="w-fit text-[var(--warning)]">
                    {REVIEW_UI_EN.homeCard.late}
                  </Badge>
                ) : null}
              </a>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The sessions of every plan, one per id (a plan written twice must not double-count). */
function collectSessions(plans: readonly Plan[]): PlannedSession[] {
  const byId = new Map<string, PlannedSession>();

  for (const plan of plans) {
    for (const week of plan.weeks) {
      for (const session of week.sessions) {
        byId.set(session.id, session);
      }
    }
  }

  return [...byId.values()];
}

/** The Review §4 link target: `/reviews?review=<id>` for a run, `?strength=<id>` for strength. */
function reviewHref(review: PendingReview): string {
  const parameter = review.kind === 'strength' ? STRENGTH_QUERY_PARAMETER : RUN_QUERY_PARAMETER;

  return `${REVIEWS_PATH}?${parameter}=${encodeURIComponent(review.plannedSessionId)}`;
}

/** The session title as plain text: control characters stripped and the length capped. */
function displayTitle(title: string): string {
  const cleaned = stripControlChars(title).trim();

  return cleaned.length > MAX_TITLE_LENGTH ? `${cleaned.slice(0, MAX_TITLE_LENGTH)}…` : cleaned;
}
