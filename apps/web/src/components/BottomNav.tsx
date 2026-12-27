import { CalendarDays, CalendarPlus, ChartLine, House, Menu } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { Link, matchPath, useLocation, useNavigate } from 'react-router-dom';

import { cn } from '../lib/utils';
import { UI_TRANSLATION_EN } from '../ui/translation';
import { isMoreDestinationPath, MoreSheet } from './MoreSheet';

const nav = UI_TRANSLATION_EN.nav;

const TAB_CLASS =
  'flex min-h-11 min-w-11 w-full flex-col items-center justify-center gap-0.5 rounded-md px-2 text-xs font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]';

const ICON_CLASS = 'h-5 w-5';

function isCurrentPage(pathname: string, to: string): boolean {
  return matchPath(to, pathname) !== null;
}

function tabClass(active: boolean): string {
  return cn(
    TAB_CLASS,
    active
      ? 'bg-[var(--accent)] text-[var(--primary-strong)]'
      : 'text-[var(--muted-foreground)] hover:bg-[var(--muted)]',
  );
}

export interface BottomNavProps {
  readonly onOpenHelp: () => void;
}

/** Five-slot bottom dock: Home, Plan, center Update-plan CTA, Progress, More. */
export function BottomNav({ onOpenHelp }: BottomNavProps): ReactElement {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [moreOpen, setMoreOpen] = useState(false);
  const onUpdatePage = isCurrentPage(pathname, '/plan/update');
  const onMoreDestination = isMoreDestinationPath(pathname);

  return (
    <>
      <nav
        aria-label={nav.primaryLabel}
        className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--border)] bg-[var(--card)] pt-1 pr-[calc(0.5rem+var(--safe-area-right))] pb-[calc(0.5rem+var(--safe-area-bottom))] pl-[calc(0.5rem+var(--safe-area-left))]"
      >
        <ul className="mx-auto flex w-full max-w-md items-stretch justify-between gap-1">
          <li className="flex-1">
            <Link
              to="/"
              aria-current={isCurrentPage(pathname, '/') ? 'page' : undefined}
              className={tabClass(isCurrentPage(pathname, '/'))}
            >
              <House aria-hidden="true" className={ICON_CLASS} />
              <span>{nav.home}</span>
            </Link>
          </li>
          <li className="flex-1">
            <Link
              to="/plan"
              aria-current={isCurrentPage(pathname, '/plan') ? 'page' : undefined}
              className={tabClass(isCurrentPage(pathname, '/plan'))}
            >
              <CalendarDays aria-hidden="true" className={ICON_CLASS} />
              <span>{nav.plan}</span>
            </Link>
          </li>
          <li className="flex-1">
            <button
              type="button"
              aria-label={nav.updatePlanLabel}
              aria-current={onUpdatePage ? 'page' : undefined}
              data-current={onUpdatePage ? 'true' : undefined}
              onClick={() => navigate('/plan/update')}
              className={cn(
                'flex min-h-11 min-w-11 w-full flex-col items-center justify-center gap-0.5 rounded-lg bg-[var(--primary)] px-2 text-xs font-medium text-[var(--primary-foreground)] transition-colors hover:bg-[var(--primary-hover)] active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]',
                onUpdatePage && 'ring-2 ring-[var(--ring)] ring-offset-2',
              )}
            >
              <CalendarPlus aria-hidden="true" className={ICON_CLASS} />
              <span>{nav.updatePlan}</span>
            </button>
          </li>
          <li className="flex-1">
            <Link
              to="/trends"
              aria-current={isCurrentPage(pathname, '/trends') ? 'page' : undefined}
              className={tabClass(isCurrentPage(pathname, '/trends'))}
            >
              <ChartLine aria-hidden="true" className={ICON_CLASS} />
              <span>{nav.progress}</span>
            </Link>
          </li>
          <li className="flex-1">
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={moreOpen}
              aria-label={nav.moreLabel}
              aria-current={onMoreDestination ? 'page' : undefined}
              onClick={() => setMoreOpen(true)}
              className={cn(
                'flex min-h-11 min-w-11 w-full flex-col items-center justify-center gap-0.5 rounded-md px-2 text-xs font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]',
                onMoreDestination
                  ? 'bg-[var(--accent)] text-[var(--primary-strong)]'
                  : 'text-[var(--muted-foreground)] hover:bg-[var(--muted)]',
              )}
            >
              <Menu aria-hidden="true" className={ICON_CLASS} />
              <span>{nav.more}</span>
            </button>
          </li>
        </ul>
      </nav>
      <MoreSheet open={moreOpen} onOpenChange={setMoreOpen} onOpenHelp={onOpenHelp} />
    </>
  );
}
