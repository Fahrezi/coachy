import { PencilLine } from 'lucide-react';
import { useState, type ReactElement } from 'react';

import type { AppServices } from '../app/services';
import { AppLink } from '../components/AppLink';
import { Button } from '../components/ui/button';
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
      {snapshot.plan === null ? null : (
        <WeekStrip
          plan={snapshot.plan}
          todayLocalDate={snapshot.today}
          selectedDate={activeDate}
          onSelectDate={setSelectedDate}
        />
      )}
      <DaySchedule
        plan={snapshot.plan}
        activities={snapshot.activities}
        todayLocalDate={snapshot.today}
        selectedDate={activeDate}
        onComplete={setActiveSessionId}
        onEdit={setActiveSessionId}
      />
      <WeekPlanSummary
        plan={snapshot.plan}
        activities={snapshot.activities}
        todayLocalDate={snapshot.today}
      />
      {snapshot.plan === null ? null : (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-card)]">
          <div className="flex flex-col gap-1">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-[var(--foreground)]">
              <PencilLine aria-hidden="true" className="h-4 w-4 text-[var(--primary-strong)]" />
              {TEXT.dashboard.updatePlanHeading}
            </h2>
            <p className="text-sm text-[var(--muted-foreground)]">
              {TEXT.dashboard.updatePlanBody}
            </p>
          </div>
          <Button asChild>
            <AppLink to="/plan/update">{TEXT.nav.updatePlanLabel}</AppLink>
          </Button>
        </section>
      )}
      <UpcomingSessions
        plan={snapshot.plan}
        todayLocalDate={snapshot.today}
        onEdit={setEditingSessionId}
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
