import type { ReactElement } from 'react';
import { BrowserRouter, Outlet, Route, Routes } from 'react-router-dom';

import { AppServicesGate, type AppServices } from './app/services';
import { AppShell } from './components/AppShell';
import ActivityPage from './routes/ActivityPage';
import AdvicePage from './routes/AdvicePage';
import FitnessPage from './routes/FitnessPage';
import HomePage from './routes/HomePage';
import NotFoundPage from './routes/NotFoundPage';
import OnboardingPage from './routes/OnboardingPage';
import PlanPage from './routes/PlanPage';
import PlanUpdatePage from './routes/PlanUpdatePage';
import ReviewsPage from './routes/ReviewsPage';
import SettingsPage from './routes/SettingsPage';
import StrengthPage from './routes/StrengthPage';
import TrendsPage from './routes/TrendsPage';

function ShellLayout(): ReactElement {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

export interface AppRoutesProps {
  /** Injected app services (tests); the browser wiring is the default (DR-110 A). */
  readonly services?: AppServices;
}

/**
 * The route tree (DR-110 D). Every page renders inside the shared shell; the router itself lives
 * in `App` so tests can mount this tree inside a `MemoryRouter`.
 *
 * `/activity/:activityId`, `/onboarding` and `/reviews` exist outside the primary nav.
 */
export function AppRoutes({ services }: AppRoutesProps = {}): ReactElement {
  return (
    <AppServicesGate services={services}>
      <Routes>
        <Route element={<ShellLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/plan" element={<PlanPage />} />
          <Route path="/plan/update" element={<PlanUpdatePage />} />
          <Route path="/activity/:activityId" element={<ActivityPage />} />
          <Route path="/trends" element={<TrendsPage />} />
          <Route path="/advice" element={<AdvicePage />} />
          <Route path="/strength" element={<StrengthPage />} />
          <Route path="/fitness" element={<FitnessPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/reviews" element={<ReviewsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </AppServicesGate>
  );
}

export default function App(): ReactElement {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
