import { useEffect, useState, type ReactElement } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import {
  stripControlChars,
  type Plan,
  type PlannedSession,
  type RunReview,
  type StrengthReview,
} from '@coach/shared';

import { derivePendingReviews, type PendingReview } from '../reviews/pending';
import { Card } from '../components/ui/card';
import { RunReviewScreen } from '../reviews/run/RunReviewScreen';
import { getBrowserReviewServices, type ReviewServices } from '../reviews/services';
import { FollowUpCard } from '../reviews/strength/FollowUpCard';
import { StrengthSessionScreen } from '../reviews/strength/StrengthSessionScreen';
import { REVIEW_UI_EN, formatReviewUi } from '../reviews/translation';
import { formatFriendlyDate } from '../ui/formatters';

/**
 * The `/reviews` route: the pending list, the 7B run review flow and the 7C strength session
 * (REQ-F02-10, REQ-F03-10, DR-84).
 *
 * The route tree and the nav stay byte-identical: the run review opens **here**, selected by
 * `?review=<plannedSessionId>`, and the strength session by `?strength=<plannedSessionId>`. With
 * no query the page lists the pending reviews (title, date and the `late` word) with links; an
 * unknown, wrong-kind or closed-window id renders one honest line and no form, so a stale link
 * never shows an empty review.
 *
 * The page is the composition root (DR-86, DR-90 C): it resolves the review services — the prop in
 * tests, the lazily built browser wiring otherwise — **in an effect**, never in the render body, so
 * nothing opens a database while React renders. A read failure is said out loud in one line and
 * never echoed or logged.
 */
export interface ReviewsPageProps {
  /** Injected review services (tests); the browser wiring is the default. */
  services?: ReviewServices;
}

/** The `?review=` parameter of the run flow (DR-84). */
const RUN_QUERY_PARAMETER = 'review';

/** The `?strength=` parameter of the strength session flow (REQ-F03-10). */
const STRENGTH_QUERY_PARAMETER = 'strength';

/** Longest rendered session title (the plan's own bound, applied again for display). */
const MAX_TITLE_LENGTH = 200;

export default function ReviewsPage({ services }: ReviewsPageProps = {}): ReactElement {
  return (
    <section className="flex flex-col gap-3">
      <h1 className="text-2xl font-semibold text-[var(--foreground)]">Reviews</h1>
      <p className="text-base text-[var(--muted-foreground)]">{REVIEW_UI_EN.reviewsPage.intro}</p>
      <ReviewsContent provided={services} />
    </section>
  );
}

/**
 * The lazily wired services: the prop when given, the browser singleton after the first effect
 * otherwise. `null` means "not wired yet", which renders nothing rather than a half-built store.
 */
function useBrowserReviewServices(provided?: ReviewServices): ReviewServices | null {
  const [browser, setBrowser] = useState<ReviewServices | null>(null);

  useEffect(() => {
    if (provided !== undefined) {
      return;
    }

    // Built on mount, never during render (DR-90 C / B-07-07): the store owns a database
    // connection, and a render pass must stay pure.
    setBrowser(getBrowserReviewServices());
  }, [provided]);

  return provided ?? browser;
}

function ReviewsContent({ provided }: { provided?: ReviewServices }): ReactElement | null {
  const services = useBrowserReviewServices(provided);

  if (services === null) {
    return null;
  }

  return (
    <>
      <ReviewsFlow services={services} />
      <FollowUpCard services={services} />
    </>
  );
}

/** The flow switch: a review id opens the run review, a strength id the session, none the list. */
function ReviewsFlow({ services }: { services: ReviewServices }): ReactElement {
  const [searchParams] = useSearchParams();
  const reviewId = searchParams.get(RUN_QUERY_PARAMETER);
  const strengthId = searchParams.get(STRENGTH_QUERY_PARAMETER);

  if (reviewId !== null) {
    return <RunReviewRoute services={services} plannedSessionId={reviewId} />;
  }

  if (strengthId !== null) {
    return <StrengthSessionRoute services={services} plannedSessionId={strengthId} />;
  }

  return <PendingReviewList services={services} />;
}

type PendingState =
  | { readonly status: 'reading' }
  | { readonly status: 'unavailable' }
  | { readonly status: 'ready'; readonly pending: readonly PendingReview[] };

function PendingReviewList({ services }: { services: ReviewServices }): ReactElement | null {
  const { store, now, timeZone } = services;
  const [state, setState] = useState<PendingState>({ status: 'reading' });

  useEffect(() => {
    let cancelled = false;
    setState({ status: 'reading' });

    void (async () => {
      try {
        const [plans, runReviews, strengthReviews] = await Promise.all([
          store.listPlans(),
          store.listRunReviews(),
          store.listStrengthReviews(),
        ]);
        const pending = derivePendingReviews({
          sessions: collectSessions(plans),
          runReviews,
          strengthReviews,
          now: now(),
          timeZone,
        });

        if (!cancelled) {
          setState({ status: 'ready', pending });
        }
      } catch {
        if (!cancelled) {
          setState({ status: 'unavailable' });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [store, timeZone]);

  if (state.status === 'reading') {
    return null;
  }

  if (state.status === 'unavailable') {
    return (
      <p className="text-base text-[var(--muted-foreground)]">
        {REVIEW_UI_EN.homeCard.unavailable}
      </p>
    );
  }

  const { pending } = state;

  if (pending.length === 0) {
    return (
      <p className="text-base text-[var(--muted-foreground)]">{REVIEW_UI_EN.homeCard.empty}</p>
    );
  }

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-lg font-semibold">{REVIEW_UI_EN.reviewsPage.pendingHeading}</h2>
      <ul className="flex flex-col gap-2">
        {pending.map((entry) => (
          <li key={entry.plannedSessionId}>{renderPendingEntry(entry)}</li>
        ))}
      </ul>
    </section>
  );
}

/** One pending session: a link into the run review or the strength session (REQ-F03-10). */
function renderPendingEntry(entry: PendingReview): ReactElement {
  const title = formatReviewUi(REVIEW_UI_EN.homeCard.title, { title: displayTitle(entry.title) });
  const parameter = entry.kind === 'strength' ? STRENGTH_QUERY_PARAMETER : RUN_QUERY_PARAMETER;

  return (
    <Card
      asChild
      className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
    >
      <Link
        className="flex min-h-11 flex-col gap-1 p-4 text-[var(--foreground)]"
        to={`/reviews?${parameter}=${encodeURIComponent(entry.plannedSessionId)}`}
      >
        <span className="text-base font-semibold">{title}</span>{' '}
        <span className="text-sm text-[var(--muted-foreground)]">
          {formatFriendlyDate(entry.sessionDate)}
        </span>{' '}
        {entry.isLate ? (
          <span className="text-sm text-[var(--muted-foreground)]">
            {REVIEW_UI_EN.homeCard.late}
          </span>
        ) : null}
      </Link>
    </Card>
  );
}

type SessionLookup =
  | { readonly status: 'reading' }
  | { readonly status: 'unavailable' }
  | { readonly status: 'ready'; readonly session: PlannedSession | null };

/** The run review of one planned session, or one honest line when the id is not a run session. */
function RunReviewRoute({
  services,
  plannedSessionId,
}: {
  readonly services: ReviewServices;
  readonly plannedSessionId: string;
}): ReactElement | null {
  return (
    <ReviewRoute
      services={services}
      plannedSessionId={plannedSessionId}
      kind="run"
      render={(session) => <RunReviewScreen session={session} services={services} />}
    />
  );
}

/**
 * The strength session of one planned session (REQ-F03-10): `/reviews?strength=<id>` opens it,
 * and the pending list links strength sessions here.
 */
function StrengthSessionRoute({
  services,
  plannedSessionId,
}: {
  readonly services: ReviewServices;
  readonly plannedSessionId: string;
}): ReactElement | null {
  return (
    <ReviewRoute
      services={services}
      plannedSessionId={plannedSessionId}
      kind="strength"
      render={(session) => <StrengthSessionScreen session={session} services={services} />}
    />
  );
}

/**
 * One session of the plan, opened as its review kind: the run review or the strength session.
 *
 * A strength id in `?review=`, a run id in `?strength=`, an unknown id and a closed-window
 * unreviewed session all render the one honest error line and no form, never an empty review.
 */
function ReviewRoute({
  services,
  plannedSessionId,
  kind,
  render,
}: {
  readonly services: ReviewServices;
  readonly plannedSessionId: string;
  readonly kind: PendingReview['kind'];
  readonly render: (session: PlannedSession) => ReactElement;
}): ReactElement | null {
  const { store, now, timeZone } = services;
  const [lookup, setLookup] = useState<SessionLookup>({ status: 'reading' });

  useEffect(() => {
    let cancelled = false;
    setLookup({ status: 'reading' });

    void (async () => {
      try {
        const [plans, runReviews, strengthReviews] = await Promise.all([
          store.listPlans(),
          store.listRunReviews(),
          store.listStrengthReviews(),
        ]);
        const sessions = collectSessions(plans);
        const session =
          sessions.find(
            (candidate) =>
              candidate.id === plannedSessionId &&
              // A strength id is not a run review and a run id is not a strength session.
              (kind === 'strength') === (candidate.slot === 'strength'),
          ) ?? null;
        const visible =
          session !== null &&
          isOpenToReview({
            session,
            sessions,
            kind,
            runReviews,
            strengthReviews,
            now: now(),
            timeZone,
          })
            ? session
            : null;

        if (!cancelled) {
          setLookup({ status: 'ready', session: visible });
        }
      } catch {
        if (!cancelled) {
          setLookup({ status: 'unavailable' });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [store, plannedSessionId, kind, now, timeZone]);

  if (lookup.status === 'reading') {
    return null;
  }

  if (lookup.status === 'unavailable') {
    return (
      <p className="text-base text-[var(--muted-foreground)]">
        {REVIEW_UI_EN.homeCard.unavailable}
      </p>
    );
  }

  if (lookup.session === null) {
    return (
      <p role="alert" className="text-base text-[var(--danger)]">
        {REVIEW_UI_EN.reviewsPage.unknownReview}
      </p>
    );
  }

  return render(lookup.session);
}

/**
 * Whether a session may be opened here: an existing review of this kind stays editable
 * (REQ-F02-7, REQ-F03-7), and an unreviewed session is open only while its DR-87 review window is
 * still active (REQ-F02-10, AC-F02-12). Anything else is rendered as the one honest error line,
 * never as an empty form.
 */
function isOpenToReview({
  session,
  sessions,
  kind,
  runReviews,
  strengthReviews,
  now,
  timeZone,
}: {
  readonly session: PlannedSession;
  readonly sessions: readonly PlannedSession[];
  readonly kind: PendingReview['kind'];
  readonly runReviews: readonly RunReview[];
  readonly strengthReviews: readonly StrengthReview[];
  readonly now: string;
  readonly timeZone: string;
}): boolean {
  const reviews: readonly {
    readonly deletedAt: string | null;
    readonly plannedSessionId: string | null;
  }[] = kind === 'strength' ? strengthReviews : runReviews;
  const hasReview = reviews.some(
    (review) => review.deletedAt === null && review.plannedSessionId === session.id,
  );

  if (hasReview) {
    return true;
  }

  return derivePendingReviews({
    sessions,
    runReviews,
    strengthReviews,
    now,
    timeZone,
  }).some((entry) => entry.plannedSessionId === session.id && entry.kind === kind);
}

/** The sessions of every plan, one per id (a plan stored twice must not double-count). */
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

/** The session title as plain text: control characters stripped and the length capped. */
function displayTitle(title: string): string {
  const cleaned = stripControlChars(title).trim();

  return cleaned.length > MAX_TITLE_LENGTH ? `${cleaned.slice(0, MAX_TITLE_LENGTH)}…` : cleaned;
}
