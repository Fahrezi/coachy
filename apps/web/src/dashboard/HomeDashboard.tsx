import { ChevronRight } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import type { AppServices } from '../app/services';
import { AppLink } from '../components/AppLink';
import { Card } from '../components/ui/card';
import { ErrorLine, LoadingLine } from '../ui/states';
import { UI_TRANSLATION_EN } from '../ui/translation';
import { AdjustmentsSection } from './AdjustmentsSection';
import { AdviceCardsSection } from './AdviceCardsSection';
import { CompleteSessionSheet } from './CompleteSessionSheet';
import { DaySchedule } from './DaySchedule';
import { ExpectedTimesCard } from './ExpectedTimesCard';
import { buildExpectedTimes } from './expectedTimes';
import { LastActivitySection } from './LastActivitySection';
import { PlanEditorSheet } from './PlanEditorSheet';
import { saveEditedPlan } from './planEdit';
import { SessionActualSummary } from './SessionActualSummary';
import { UpcomingSessions } from './UpcomingSessions';
import { useDashboard } from './useDashboard';
import { WeekPlanSummary } from './WeekPlanSummary';
import { WeekStrip } from './WeekStrip';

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

export function HomeDashboard({ services }: HomeDashboardProps): ReactElement {
  const { status, snapshot, reload } = useDashboard(services);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  if (status === 'loading') {
    return <LoadingLine />;
  }

  if (status === 'error' || snapshot === null) {
    return <ErrorLine onRetry={reload} />;
  }

  const activeDate = selectedDate ?? snapshot.today;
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

  const editingSession =
    editingSessionId === null
      ? null
      : (sessions.find((session) => session.id === editingSessionId) ?? null);
  const homeAdjustments = snapshot.adjustments.filter(
    (adjustment) =>
      adjustment.status === 'proposed' || adjustment.id === snapshot.undoableAdjustmentId,
  );
  const expectedTimes = buildExpectedTimes({
    profile: snapshot.profile,
    goal: snapshot.goal,
    plan: snapshot.plan,
    activities: snapshot.activities,
    runReviews: snapshot.runReviews,
    strengthReviews: snapshot.strengthReviews,
    today: snapshot.today,
  });

  return (
    <div className="flex flex-col gap-6 text-[var(--foreground)]">
      <WeekStrip
        plan={snapshot.plan}
        todayLocalDate={snapshot.today}
        selectedDate={activeDate}
        onSelectDate={setSelectedDate}
      />
      <DaySchedule
        plan={snapshot.plan}
        activities={snapshot.activities}
        todayLocalDate={snapshot.today}
        selectedDate={activeDate}
        onComplete={setActiveSessionId}
        onEdit={setActiveSessionId}
      />
      {snapshot.plan === null ? null : (
        <Card
          asChild
          className="transition-colors hover:bg-[var(--muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] active:opacity-90"
        >
          <AppLink
            to="/plan/update"
            aria-label={TEXT.nav.updatePlanLabel}
            className="flex min-h-11 items-center justify-between gap-3 p-4 text-[var(--card-foreground)]"
          >
            <div className="flex flex-col gap-1">
              <h2 className="text-[length:var(--font-size-body)] font-bold leading-tight text-[var(--foreground)]">
                {TEXT.dashboard.updatePlanHeading}
              </h2>
              <p className="text-[length:var(--font-size-hint)] text-[var(--muted-foreground)]">
                {TEXT.dashboard.updatePlanBody}
              </p>
            </div>
            <ChevronRight
              aria-hidden="true"
              className="h-[1.25rem] w-[1.25rem] shrink-0 text-[var(--primary)]"
            />
          </AppLink>
        </Card>
      )}
      <UpcomingSessions
        plan={snapshot.plan}
        todayLocalDate={snapshot.today}
        onEdit={setEditingSessionId}
      />
      <WeekPlanSummary
        plan={snapshot.plan}
        activities={snapshot.activities}
        todayLocalDate={snapshot.today}
      />
      <ExpectedTimesCard
        estimate={expectedTimes.estimate}
        actualAvg={expectedTimes.actualAvg}
        outlook={expectedTimes.outlook}
      />
      <SessionActualSummary
        plan={snapshot.plan}
        activities={snapshot.activities}
        todayLocalDate={snapshot.today}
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
      {snapshot.plan !== null && editingSession !== null ? (
        <PlanEditorSheet
          open
          plan={snapshot.plan}
          session={editingSession}
          todayLocalDate={snapshot.today}
          onClose={() => {
            setEditingSessionId(null);
          }}
          onSave={async (nextPlan) => {
            await saveEditedPlan(services, nextPlan);
            reload();
          }}
        />
      ) : null}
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
