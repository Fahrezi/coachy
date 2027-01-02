import { CalendarDays, CalendarPlus, ChartLine, House, Menu } from 'lucide-react';
import { useState, type ReactElement } from 'react';
import { Link, matchPath, useLocation, useNavigate } from 'react-router-dom';

import { cn } from '../lib/utils';
import { UI_TRANSLATION_EN } from '../ui/translation';
import { isMoreDestinationPath, MoreSheet } from './MoreSheet';
import { Button } from './ui/button';

const nav = UI_TRANSLATION_EN.nav;

const TAB_CLASS =
  'flex min-h-11 min-w-11 w-full flex-col items-center justify-center gap-0.5 rounded-[var(--radius-option)] px-2 py-1 text-xs font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]';

const ICON_CLASS = 'h-[1.375rem] w-[1.375rem]';

function isCurrentPage(pathname: string, to: string): boolean {
  return matchPath(to, pathname) !== null;
}

function tabClass(active: boolean): string {
  return cn(
    TAB_CLASS,
    active
      ? 'bg-[var(--color-primary-soft)] text-[var(--primary)] hover:bg-[var(--color-primary-soft)]'
      : 'text-[var(--muted-foreground)] hover:bg-transparent',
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
            <Button asChild variant="ghost" className={tabClass(isCurrentPage(pathname, '/'))}>
              <Link
                to="/"
                aria-current={isCurrentPage(pathname, '/') ? 'page' : undefined}
              >
                <House aria-hidden="true" className={ICON_CLASS} />
                <span>{nav.home}</span>
              </Link>
            </Button>
          </li>
          <li className="flex-1">
            <Button asChild variant="ghost" className={tabClass(isCurrentPage(pathname, '/plan'))}>
              <Link
                to="/plan"
                aria-current={isCurrentPage(pathname, '/plan') ? 'page' : undefined}
              >
                <CalendarDays aria-hidden="true" className={ICON_CLASS} />
                <span>{nav.plan}</span>
              </Link>
            </Button>
          </li>
          <li className="flex-1">
            <Button
              variant="ghost"
              aria-label={nav.updatePlanLabel}
              aria-current={onUpdatePage ? 'page' : undefined}
              data-current={onUpdatePage ? 'true' : undefined}
              onClick={() => navigate('/plan/update')}
              className={tabClass(onUpdatePage)}
            >
              <CalendarPlus aria-hidden="true" className={ICON_CLASS} />
              <span>{nav.updatePlan}</span>
            </Button>
          </li>
          <li className="flex-1">
            <Button
              asChild
              variant="ghost"
              className={tabClass(isCurrentPage(pathname, '/trends'))}
            >
              <Link
                to="/trends"
                aria-current={isCurrentPage(pathname, '/trends') ? 'page' : undefined}
              >
                <ChartLine aria-hidden="true" className={ICON_CLASS} />
                <span>{nav.progress}</span>
              </Link>
            </Button>
          </li>
          <li className="flex-1">
            <Button
              variant="ghost"
              aria-haspopup="dialog"
              aria-expanded={moreOpen}
              aria-label={nav.moreLabel}
              aria-current={onMoreDestination ? 'page' : undefined}
              onClick={() => setMoreOpen(true)}
              className={tabClass(onMoreDestination)}
            >
              <Menu aria-hidden="true" className={ICON_CLASS} />
              <span>{nav.more}</span>
            </Button>
          </li>
        </ul>
      </nav>
      <MoreSheet open={moreOpen} onOpenChange={setMoreOpen} onOpenHelp={onOpenHelp} />
    </>
  );
}
