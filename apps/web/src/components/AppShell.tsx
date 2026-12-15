import type { ReactElement, ReactNode } from 'react';
import { NavLink } from 'react-router-dom';

type NavItem = {
  readonly to: string;
  readonly label: string;
};

const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', label: 'Home' },
  { to: '/plan', label: 'Plan' },
  { to: '/reviews', label: 'Reviews' },
  { to: '/settings', label: 'Settings' },
];

/**
 * Shared shell: app name in a header, the four-item navigation, and the page
 * content inside `<main>`. Layout is fluid so it works from 375 px upwards:
 * no fixed widths, wrapping nav, and nav tap targets of at least 44 px.
 */
export function AppShell({ children }: { children: ReactNode }): ReactElement {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white px-4 py-3">
        <span className="text-base font-semibold">Running Coach</span>
      </header>
      <nav aria-label="Primary" className="border-b border-slate-200 bg-white px-2 py-1">
        <ul className="flex flex-wrap items-center gap-1">
          {NAV_ITEMS.map((item) => (
            <li key={item.to}>
              <NavLink
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  [
                    'flex min-h-11 items-center rounded px-3 text-sm font-medium',
                    isActive ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100',
                  ].join(' ')
                }
              >
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <main className="w-full flex-1 px-4 py-6">{children}</main>
    </div>
  );
}
