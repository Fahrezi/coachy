import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';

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
  { to: '/strength', key: 'strength' },
  { to: '/advice', key: 'advice' },
  { to: '/fitness', key: 'fitness' },
  { to: '/settings', key: 'settings' },
  { to: '/reviews', key: 'reviews' },
] as const;

export interface MoreSheetProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly onOpenHelp: () => void;
}

/** Secondary destinations that do not fit in the five-slot bottom dock. */
export function MoreSheet({ open, onOpenChange, onOpenHelp }: MoreSheetProps): ReactElement {
  const nav = UI_TRANSLATION_EN.nav;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{nav.moreTitle}</SheetTitle>
          <SheetDescription>{nav.moreDescription}</SheetDescription>
        </SheetHeader>
        <ul className="flex flex-col gap-1">
          {MORE_ITEMS.map((item) => (
            <li key={item.to}>
              <SheetClose asChild>
                <Link
                  to={item.to}
                  className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                >
                  {nav[item.key]}
                </Link>
              </SheetClose>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => {
                onOpenChange(false);
                onOpenHelp();
              }}
              className="flex min-h-11 w-full items-center rounded-md px-3 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--muted)] active:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            >
              {nav.help}
            </button>
          </li>
        </ul>
      </SheetContent>
    </Sheet>
  );
}
