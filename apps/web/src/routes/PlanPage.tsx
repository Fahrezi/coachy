import { useEffect, useState, type ReactElement } from 'react';
import { useInRouterContext, useLocation, useSearchParams } from 'react-router-dom';

import { useOptionalAppServices, type AppServices } from '../app/services';
import { AppLink } from '../components/AppLink';
import { Button } from '../components/ui/button';
import { IcsDownloadButton } from '../calendar/IcsDownloadButton';
import { AddSessionSheet } from '../dashboard/AddSessionSheet';
import { CompleteSessionSheet } from '../dashboard/CompleteSessionSheet';
import { PlanEditorSheet } from '../dashboard/PlanEditorSheet';
import { PlanView } from '../dashboard/PlanView';
import { loadPlanRecords, type PlanRecords } from '../dashboard/records';
import { localToday } from '../onboarding/dates';
import { saveEditedPlan } from '../dashboard/planEdit';
import { deriveLocalDate } from '../import/activity';
import { ImportPanel, selectPlan } from '../import/ImportPanel';
import { matchActivities, type SessionMatch } from '../import/match';
import {
  getBrowserImportServices,
  ImportServicesProvider,
  useImportServices,
  type ImportServices,
} from '../import/services';
import { ErrorLine, LoadingLine } from '../ui/states';
import { UI_TRANSLATION_EN } from '../ui/translation';

/**
 * The `/plan` route (REQ-F04-1, REQ-F04-2): every week of the newest plan with its derived
 * session statuses and an inline session detail, plus the Phase 6 `ImportPanel` in its labelled
 * "Import an activity" section.
 *
 * It keeps its page contract: exactly one level-1 heading reading `Plan`, one shell main landmark
 * and no new route. The plan, the activities and the review markers are read from the injected
 * `AppServices` adapter (validated per row in `dashboard/records`); a bare mount with only
 * `ImportServices` falls back to the activity store for the plan and the activities, so the
 * Phase 6 tests keep working.
 *
 * "Missed on app open" is **derived on read** (REQ-F04-8, DR-75 item 4): `matchActivities` runs
 * with `today = deriveLocalDate(now(), timeZone)` and no status is ever written anywhere.
 */
export interface PlanPageProps {
  /** Injected import services (tests); the browser wiring is the default. */
  services?: ImportServices;
  /** Injected app services (tests); the provider value or the store fallback is the default. */
  appServices?: AppServices;
}

interface PlanData {
  readonly records: PlanRecords;
  readonly matches: readonly SessionMatch[];
}

type PlanState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly data: PlanData }
  | { readonly status: 'error' };

function PlanUpdateBanner(): ReactElement | null {
  const location = useLocation();
  const state = location.state as { readonly planUpdated?: boolean } | null;

  if (state?.planUpdated !== true) {
    return null;
  }

  return (
    <p
      role="status"
      className="rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-[var(--shadow-card)] p-3 text-base text-[var(--foreground)]"
    >
      {UI_TRANSLATION_EN.planUpdate.review.updatedBanner}
    </p>
  );
}

export default function PlanPage({ services, appServices }: PlanPageProps = {}): ReactElement {
  const inRouter = useInRouterContext();

  return inRouter ? (
    <RouterPlanPage services={services} appServices={appServices} />
  ) : (
    <PlanPageContent services={services} appServices={appServices} inRouter={false} />
  );
}

function RouterPlanPage({ services, appServices }: PlanPageProps): ReactElement {
  const [searchParams, setSearchParams] = useSearchParams();

  return (
    <PlanPageContent
      services={services}
      appServices={appServices}
      inRouter
      searchParams={searchParams}
      setSearchParams={(update) => {
        setSearchParams(update, { replace: true });
      }}
    />
  );
}

function PlanPageContent({
  services,
  appServices,
  inRouter,
  searchParams = null,
  setSearchParams,
}: PlanPageProps & {
  readonly inRouter: boolean;
  readonly searchParams?: URLSearchParams | null;
  readonly setSearchParams?: (update: (previous: URLSearchParams) => URLSearchParams) => void;
}): ReactElement {
  const context = useOptionalAppServices();
  const resolvedApp = appServices ?? context;
  const resolved = services ?? getBrowserImportServices();

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold text-[var(--foreground)]">
          {UI_TRANSLATION_EN.nav.plan}
        </h1>
        <Button asChild>
          <AppLink to="/plan/update">{UI_TRANSLATION_EN.nav.updatePlanLabel}</AppLink>
        </Button>
      </div>
      {inRouter ? <PlanUpdateBanner /> : null}
      <ImportServicesProvider value={resolved}>
        <PlanScreen
          appServices={resolvedApp}
          searchParams={searchParams}
          setSearchParams={setSearchParams}
        />
      </ImportServicesProvider>
    </section>
  );
}

function parseWeekParam(value: string | null): number | null {
  if (value === null || !/^\d+$/.test(value)) {
    return null;
  }
  const parsed = Number.parseInt(value, 10);
  return parsed > 0 ? parsed : null;
}

function PlanScreen({
  appServices,
  searchParams,
  setSearchParams,
}: {
  readonly appServices: AppServices | null;
  readonly searchParams: URLSearchParams | null;
  readonly setSearchParams?: (update: (previous: URLSearchParams) => URLSearchParams) => void;
}): ReactElement {
  const { store, now: storeNow, timeZone: storeZone } = useImportServices();
  const [state, setState] = useState<PlanState>({ status: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    searchParams?.get('session') ?? null,
  );
  const [editingSessionId, setEditingSessionId] = useState<string | null>(
    searchParams?.get('edit') === '1' ? (searchParams.get('session') ?? null) : null,
  );
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [addingWeekNo, setAddingWeekNo] = useState<number | null>(null);
  const [focusedWeekNo, setFocusedWeekNo] = useState<number | null>(
    parseWeekParam(searchParams?.get('week') ?? null),
  );

  function updateQuery(mutate: (params: URLSearchParams) => void): void {
    setSearchParams?.((previous) => {
      const next = new URLSearchParams(previous);
      mutate(next);
      return next;
    });
  }

  function selectSession(sessionId: string | null): void {
    setSelectedSessionId(sessionId);
    updateQuery((params) => {
      params.delete('edit');
      if (sessionId === null) {
        params.delete('session');
        return;
      }
      params.set('session', sessionId);
      const session = readySessions.find((candidate) => candidate.id === sessionId);
      if (session !== undefined) {
        params.set('week', String(session.weekNo));
        setFocusedWeekNo(session.weekNo);
      }
    });
  }

  useEffect(() => {
    let cancelled = false;

    setState({ status: 'loading' });

    void (async () => {
      const now = (): string => (appServices === null ? storeNow() : appServices.now());
      const timeZone = appServices === null ? storeZone : appServices.timeZone;

      try {
        let records: PlanRecords;

        if (appServices === null) {
          const [activities, plans] = await Promise.all([
            store.listActivities(),
            store.listPlans(),
          ]);
          records = {
            plan: selectPlan(plans),
            activities,
            runReviews: [],
            strengthReviews: [],
            skipped: 0,
          };
        } else {
          records = await loadPlanRecords(appServices);
        }

        const matches = matchActivities({
          plan: records.plan,
          activities: records.activities,
          today: deriveLocalDate(now(), timeZone),
        });

        if (!cancelled) {
          setState({ status: 'ready', data: { records, matches } });
        }
      } catch {
        if (!cancelled) {
          setState({ status: 'error' });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // The services, the zone and the reload counter are the triggers; the clock is read through
    // the seam's function, so a fresh function identity cannot re-trigger the read.
  }, [appServices, store, storeZone, reloadKey]);

  function afterSave(): void {
    setReloadKey((key) => key + 1);
  }

  const todayLocalDate =
    appServices === null ? deriveLocalDate(storeNow(), storeZone) : localToday(appServices);
  const readyPlan = state.status === 'ready' ? state.data.records.plan : null;
  const readySessions = readyPlan === null ? [] : readyPlan.weeks.flatMap((week) => week.sessions);
  const editingSession =
    state.status === 'ready' && readyPlan !== null && editingSessionId !== null
      ? (readySessions.find((session) => session.id === editingSessionId) ?? null)
      : null;
  const activeSession =
    state.status === 'ready' && activeSessionId !== null
      ? (readySessions.find((session) => session.id === activeSessionId) ?? null)
      : null;
  const activeActivity =
    state.status === 'ready' && activeSession !== null
      ? (state.data.records.activities.find(
          (activity) =>
            activity.deletedAt === null && activity.plannedSessionId === activeSession.id,
        ) ?? null)
      : null;
  const activeReview =
    state.status === 'ready' && activeSession !== null
      ? (state.data.records.runReviews.find(
          (review) =>
            review.deletedAt === null &&
            (review.plannedSessionId === activeSession.id ||
              (activeActivity !== null && review.activityId === activeActivity.id)),
        ) ?? null)
      : null;

  return (
    <>
      {state.status === 'loading' ? <LoadingLine /> : null}
      {state.status === 'error' ? (
        <ErrorLine
          onRetry={() => {
            setReloadKey((key) => key + 1);
          }}
        />
      ) : null}
      {state.status === 'ready' ? (
        <>
          <PlanView
            plan={state.data.records.plan}
            matches={state.data.matches}
            activities={state.data.records.activities}
            runReviews={state.data.records.runReviews}
            strengthReviews={state.data.records.strengthReviews}
            skipped={state.data.records.skipped}
            todayLocalDate={todayLocalDate}
            selectedSessionId={selectedSessionId}
            focusedWeekNo={focusedWeekNo}
            onSelectedSessionChange={selectSession}
            onEditSession={
              appServices === null
                ? undefined
                : (session) => {
                    setEditingSessionId(session.id);
                    selectSession(session.id);
                    updateQuery((params) => {
                      params.set('edit', '1');
                    });
                  }
            }
            onCompleteSession={
              appServices === null
                ? undefined
                : (session) => {
                    setActiveSessionId(session.id);
                    selectSession(session.id);
                  }
            }
            onAddSession={
              appServices === null
                ? undefined
                : (weekNo) => {
                    setAddingWeekNo(weekNo);
                  }
            }
          />
          {readyPlan !== null && editingSession !== null && appServices !== null ? (
            <PlanEditorSheet
              open
              plan={readyPlan}
              session={editingSession}
              todayLocalDate={todayLocalDate}
              onClose={() => {
                setEditingSessionId(null);
                updateQuery((params) => {
                  params.delete('edit');
                });
              }}
              onSave={async (nextPlan) => {
                await saveEditedPlan(appServices, nextPlan);
                setReloadKey((key) => key + 1);
              }}
            />
          ) : null}
          {readyPlan !== null && activeSession !== null && appServices !== null ? (
            <CompleteSessionSheet
              open
              planId={readyPlan.id}
              session={activeSession}
              todayLocalDate={todayLocalDate}
              services={appServices}
              existingActivity={activeActivity}
              existingReview={activeReview}
              onClose={() => {
                setActiveSessionId(null);
              }}
              onSaved={() => {
                setReloadKey((key) => key + 1);
              }}
              onUndone={() => {
                setReloadKey((key) => key + 1);
              }}
            />
          ) : null}
          {readyPlan !== null && addingWeekNo !== null && appServices !== null ? (
            <AddSessionSheet
              open
              plan={readyPlan}
              weekNo={addingWeekNo}
              todayLocalDate={todayLocalDate}
              services={appServices}
              onClose={() => {
                setAddingWeekNo(null);
              }}
              onSave={async (nextPlan) => {
                await saveEditedPlan(appServices, nextPlan);
                setReloadKey((key) => key + 1);
              }}
            />
          ) : null}
          {state.data.records.plan === null ? null : (
            <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-[var(--shadow-card)] p-4">
              <IcsDownloadButton services={appServices} />
            </div>
          )}
        </>
      ) : null}

      <section className="rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-[var(--shadow-card)] flex flex-col gap-2 p-4">
        <h2 className="text-lg font-semibold text-[var(--foreground)]">
          {UI_TRANSLATION_EN.plan.importHeading}
        </h2>
        <ImportPanel onSaved={afterSave} />
      </section>
    </>
  );
}
