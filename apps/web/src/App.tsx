import type { ReactElement } from 'react';
import { BrowserRouter, Outlet, Route, Routes } from 'react-router-dom';

import { AppShell } from './components/AppShell';
import HomePage from './routes/HomePage';
import NotFoundPage from './routes/NotFoundPage';
import PlanPage from './routes/PlanPage';
import ReviewsPage from './routes/ReviewsPage';
import SettingsPage from './routes/SettingsPage';

function ShellLayout(): ReactElement {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

/**
 * Route tree. Every page renders inside the shared shell; the router itself
 * lives in `App` so tests can mount this tree inside a `MemoryRouter`.
 */
export function AppRoutes(): ReactElement {
  return (
    <Routes>
      <Route element={<ShellLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/plan" element={<PlanPage />} />
        <Route path="/reviews" element={<ReviewsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default function App(): ReactElement {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
