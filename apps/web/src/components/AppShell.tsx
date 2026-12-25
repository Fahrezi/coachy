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
 * nav tap targets of at least 44 px. Below `sm` the nav is docked to the bottom edge (four links,
 * then three) by CSS order only, so there is a single nav and the DOM order does not change.
 * Padding includes the safe-area insets for notched phones. Dark/light follows `prefers-color-scheme` through `dark:`
 * classes; there is no toggle and no stored preference.
 */
export function AppShell({ children }: { children: ReactNode }): ReactElement {
  const { pathname } = useLocation();

  return (
    <div className="flex min-h-dvh flex-col bg-orange-50 text-stone-900 dark:bg-stone-900 dark:text-stone-50">
      <header className="glass-panel rounded-none border-x-0 border-t-0 pt-[calc(0.75rem+var(--safe-area-top))] pr-[calc(1rem+var(--safe-area-right))] pb-3 pl-[calc(1rem+var(--safe-area-left))]">
        <span className="text-base font-semibold">{UI_TRANSLATION_EN.common.appName}</span>
      </header>
      <nav
        aria-label={UI_TRANSLATION_EN.nav.primaryLabel}
        className="glass-panel sticky bottom-0 z-10 order-last rounded-none border-x-0 border-b-0 pt-1 pr-[calc(0.5rem+var(--safe-area-right))] pb-[calc(0.25rem+var(--safe-area-bottom))] pl-[calc(0.5rem+var(--safe-area-left))] sm:static sm:order-none sm:border-t-0 sm:border-b sm:pb-1"
      >
        <ul className="flex flex-wrap items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const isActive = isCurrentPage(pathname, item.to);

            return (
              <li key={item.to} className="grow basis-[22%] sm:grow-0 sm:basis-auto">
                <Link
                  to={item.to}
                  aria-current={isActive ? 'page' : undefined}
                  className={[
                    'flex min-h-11 items-center justify-center rounded-lg px-1 text-sm font-medium sm:px-3',
                    'focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--glass-primary)]',
                    isActive
                      ? 'bg-slate-900 text-white shadow-[inset_0_-3px_0_var(--glass-primary)] dark:bg-slate-100 dark:text-slate-900'
                      : 'text-slate-700 hover:bg-orange-100 dark:text-slate-200 dark:hover:bg-stone-700',
                  ].join(' ')}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <main className="w-full flex-1 py-6 pr-[calc(1rem+var(--safe-area-right))] pl-[calc(1rem+var(--safe-area-left))]">
        {children}
      </main>
    </div>
  );
}
