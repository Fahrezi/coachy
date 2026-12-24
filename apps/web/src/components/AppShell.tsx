import type { ReactElement, ReactNode } from 'react';
import { Link, matchPath, useLocation } from 'react-router-dom';

import { UI_TRANSLATION_EN } from '../ui/translation';

type NavItem = {
  readonly to: string;
  readonly label: string;
};

/**
 * The seven primary destinations in the contract order (DR-110 D): Home, Plan, Trends, Advice,
 * Strength, Fitness, Settings. `/onboarding`, `/activity/:activityId` and `/reviews` are reachable
 * in-page and intentionally stay out of the primary nav.
 */
const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', label: UI_TRANSLATION_EN.nav.home },
  { to: '/plan', label: UI_TRANSLATION_EN.nav.plan },
  { to: '/trends', label: UI_TRANSLATION_EN.nav.trends },
  { to: '/advice', label: UI_TRANSLATION_EN.nav.advice },
  { to: '/strength', label: UI_TRANSLATION_EN.nav.strength },
  { to: '/fitness', label: UI_TRANSLATION_EN.nav.fitness },
  { to: '/settings', label: UI_TRANSLATION_EN.nav.settings },
];

/**
 * Is `to` the page currently rendered? Uses react-router's own `matchPath` with the route path and
 * `end: true`, so the answer matches the route tree exactly: `/plan` and `/plan/` match `/plan`
 * (trailing slash), `/PLAN` matches case-insensitively, and `/plan/extra` matches nothing because
 * it renders the `*` (Not found) route.
 */
function isCurrentPage(pathname: string, to: string): boolean {
  return matchPath(to, pathname) !== null;
}

/**
 * Shared shell: app name in a header, the seven-item navigation, and the page content inside
 * `<main>`. Layout is fluid so it works from 375 px upwards: no fixed widths, wrapping nav, and
 * nav tap targets of at least 44 px. Dark/light follows `prefers-color-scheme` through `dark:`
 * classes; there is no toggle and no stored preference.
 */
export function AppShell({ children }: { children: ReactNode }): ReactElement {
  const { pathname } = useLocation();

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-900">
        <span className="text-base font-semibold">{UI_TRANSLATION_EN.common.appName}</span>
      </header>
      <nav
        aria-label={UI_TRANSLATION_EN.nav.primaryLabel}
        className="border-b border-slate-200 bg-white px-2 py-1 dark:border-slate-700 dark:bg-slate-900"
      >
        <ul className="flex flex-wrap items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const isActive = isCurrentPage(pathname, item.to);

            return (
              <li key={item.to}>
                <Link
                  to={item.to}
                  aria-current={isActive ? 'page' : undefined}
                  className={[
                    'flex min-h-11 items-center rounded px-3 text-sm font-medium',
                    isActive
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800',
                  ].join(' ')}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <main className="w-full flex-1 px-4 py-6">{children}</main>
    </div>
  );
}
