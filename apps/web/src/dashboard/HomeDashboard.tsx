import { useState, type ReactElement } from 'react';

import type { AppServices } from '../app/services';
import { ErrorLine, LoadingLine } from '../ui/states';
import { UI_TRANSLATION_EN } from '../ui/translation';
import { AdjustmentsSection } from './AdjustmentsSection';
import { AdviceCardsSection } from './AdviceCardsSection';
import { CompleteSessionSheet } from './CompleteSessionSheet';
import { LastActivitySection } from './LastActivitySection';
import { SessionActualSummary } from './SessionActualSummary';
import { TodaySessionCard } from './TodaySessionCard';
import { UpcomingSessions } from './UpcomingSessions';
import { useDashboard } from './useDashboard';

/**
 * The Home dashboard (REQ-F03-6): Today (today's session with its target paces), the last
 * activity with its link, the most recent advice cards, and the proposed adjustments with
 * Accept / Reject (Undo for the most recent accepted one) and a diff view.
 *
 * One resource: loading line, error line with Retry, then the four sections — each with its own
 * empty state. `runEngine` runs once per load and again when an activity write is observed
 * (REQ-F03-3).
 */
const TEXT = UI_TRANSLATION_EN;

export interface HomeDashboardProps {
  readonly services: AppServices;
}

function openPlanScreen(): void {
  if (typeof window !== 'undefined') {
    window.location.assign('/plan');
  }
}

export function HomeDashboard({ services }: HomeDashboardProps): ReactElement {
  const { status, snapshot, reload } = useDashboard(services);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  if (status === 'loading') {
    return <LoadingLine />;
  }

  if (status === 'error' || snapshot === null) {
    return <ErrorLine onRetry={reload} />;
  }

  const sessions =
    snapshot.plan === null ? [] : snapshot.plan.weeks.flatMap((week) => week.sessions);
  const activeSession =
    activeSessionId === null
      ? null
      : (sessions.find((session) => session.id === activeSessionId) ?? null);
  const existingActivity =
    activeSession === null
      ? null
      : (snapshot.activities.find(
          (activity) =>
            activity.deletedAt === null && activity.plannedSessionId === activeSession.id,
        ) ?? null);
  const existingReview =
    activeSession === null
      ? null
      : (snapshot.runReviews.find(
          (review) =>
            review.deletedAt === null &&
            (review.plannedSessionId === activeSession.id ||
              (existingActivity !== null && review.activityId === existingActivity.id)),
        ) ?? null);

  const homeAdjustments = snapshot.adjustments.filter(
    (adjustment) =>
      adjustment.status === 'proposed' || adjustment.id === snapshot.undoableAdjustmentId,
  );

  return (
    <div className="glass-text flex flex-col gap-4">
      <TodaySessionCard
        plan={snapshot.plan}
        activities={snapshot.activities}
        todayLocalDate={snapshot.today}
        onComplete={setActiveSessionId}
        onEdit={setActiveSessionId}
      />
      <SessionActualSummary
        plan={snapshot.plan}
        activities={snapshot.activities}
        todayLocalDate={snapshot.today}
      />
      <UpcomingSessions
        plan={snapshot.plan}
        todayLocalDate={snapshot.today}
        onEdit={openPlanScreen}
      />
      <LastActivitySection activity={snapshot.lastActivity} review={snapshot.lastActivityReview} />
      <AdviceCardsSection
        advice={snapshot.advice}
        engineFailed={snapshot.engineFailed}
        engineReady={snapshot.engineReady}
        onRetry={reload}
      />
      <AdjustmentsSection
        services={services}
        heading={TEXT.dashboard.adjustmentsHeading}
        adjustments={homeAdjustments}
        diffs={snapshot.diffs}
        violations={snapshot.violations}
        undoableAdjustmentId={snapshot.undoableAdjustmentId}
        emptyText={TEXT.dashboard.adjustmentsEmpty}
        onChanged={reload}
      />
      {activeSession === null ? null : (
        <CompleteSessionSheet
          open
          planId={snapshot.plan?.id ?? null}
          session={activeSession}
          todayLocalDate={snapshot.today}
          services={services}
          existingActivity={existingActivity}
          existingReview={existingReview}
          onClose={() => {
            setActiveSessionId(null);
          }}
          onSaved={() => {
            reload();
          }}
          onUndone={() => {
            reload();
          }}
        />
      )}
    </div>
  );
}
