import {
  Activity,
  CircleHelp,
  ClipboardCheck,
  Dumbbell,
  MessageSquareText,
  Settings,
} from 'lucide-react';
import type { ReactElement } from 'react';
import { Link, matchPath, useLocation } from 'react-router-dom';

import { cn } from '../lib/utils';
import { UI_TRANSLATION_EN } from '../ui/translation';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from './ui/sheet';

const MORE_ITEMS = [
  { to: '/strength', key: 'strength', icon: Dumbbell },
  { to: '/advice', key: 'advice', icon: MessageSquareText },
  { to: '/fitness', key: 'fitness', icon: Activity },
  { to: '/settings', key: 'settings', icon: Settings },
  { to: '/reviews', key: 'reviews', icon: ClipboardCheck },
] as const;

/** True when the current path is one of the More sheet's secondary destinations. */
export function isMoreDestinationPath(pathname: string): boolean {
  return MORE_ITEMS.some((item) => matchPath(item.to, pathname) !== null);
}

export interface MoreSheetProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly onOpenHelp: () => void;
}

/** Secondary destinations that do not fit in the five-slot bottom dock. */
export function MoreSheet({ open, onOpenChange, onOpenHelp }: MoreSheetProps): ReactElement {
  const nav = UI_TRANSLATION_EN.nav;
  const { pathname } = useLocation();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{nav.moreTitle}</SheetTitle>
          <SheetDescription>{nav.moreDescription}</SheetDescription>
        </SheetHeader>
        <ul className="flex flex-col gap-1">
          {MORE_ITEMS.map((item) => {
            const active = matchPath(item.to, pathname) !== null;
            const Icon = item.icon;

            return (
              <li key={item.to}>
                <SheetClose asChild>
                  <Link
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]',
                      active
                        ? 'bg-[var(--accent)] text-[var(--primary-strong)]'
                        : 'text-[var(--foreground)] hover:bg-[var(--muted)]',
                    )}
                  >
                    <Icon aria-hidden="true" className="h-4 w-4" />
                    {nav[item.key]}
                  </Link>
                </SheetClose>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => {
                onOpenChange(false);
                onOpenHelp();
              }}
              className="flex min-h-11 w-full items-center gap-2 rounded-md px-3 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--muted)] active:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            >
              <CircleHelp aria-hidden="true" className="h-4 w-4" />
              {nav.help}
            </button>
          </li>
        </ul>
      </SheetContent>
    </Sheet>
  );
}
