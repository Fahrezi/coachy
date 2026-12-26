import type { ReactElement } from 'react';

import { GLOSSARY_TERMS } from '../ui/glossary';
import { UI_TRANSLATION_EN } from '../ui/translation';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from './ui/sheet';

export interface HelpSheetProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

/** Full glossary so no explanation is available only through a hover tooltip. */
export function HelpSheet({ open, onOpenChange }: HelpSheetProps): ReactElement {
  const nav = UI_TRANSLATION_EN.nav;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{nav.helpTitle}</SheetTitle>
          <SheetDescription>{nav.helpDescription}</SheetDescription>
        </SheetHeader>
        <dl className="flex flex-col gap-3">
          {GLOSSARY_TERMS.map((term) => (
            <div
              key={term.id}
              className="border-b border-[var(--border)] pb-3 last:border-b-0 last:pb-0"
            >
              <dt className="text-sm font-semibold text-[var(--foreground)]">{term.label}</dt>
              <dd className="mt-1 flex flex-col gap-1 text-sm text-[var(--muted-foreground)]">
                <p>{term.short}</p>
                <p>{term.detail}</p>
                <p className="text-[var(--foreground)]">{term.example}</p>
              </dd>
            </div>
          ))}
        </dl>
      </SheetContent>
    </Sheet>
  );
}
