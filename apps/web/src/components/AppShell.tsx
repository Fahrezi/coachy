import { CircleHelp } from 'lucide-react';
import { useState, type ReactElement, type ReactNode } from 'react';

import { UI_TRANSLATION_EN } from '../ui/translation';
import { BottomNav } from './BottomNav';
import { HelpSheet } from './HelpSheet';
import { ThemeToggle } from './ThemeToggle';
import { Button } from './ui/button';

/**
 * Shared shell: app name and a terms-guide button in the header, centered main content, and the
 * five-slot bottom dock (Home, Plan, center Update-plan CTA, Progress, More). Padding carries the
 * safe-area insets for notched phones; light/dark follows the token layer.
 */
export function AppShell({ children }: { children: ReactNode }): ReactElement {
  const [helpOpen, setHelpOpen] = useState(false);
  const nav = UI_TRANSLATION_EN.nav;

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--background)] text-[var(--foreground)]">
      <header className="border-b border-[var(--border)] bg-[var(--card)] pt-[calc(0.75rem+var(--safe-area-top))] pr-[calc(1rem+var(--safe-area-right))] pb-3 pl-[calc(1rem+var(--safe-area-left))]">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-2">
          <span className="text-base font-semibold">{UI_TRANSLATION_EN.common.appName}</span>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Button
              variant="ghost"
              size="icon"
              aria-label={nav.helpLabel}
              aria-haspopup="dialog"
              aria-expanded={helpOpen}
              onClick={() => {
                setHelpOpen(true);
              }}
              className="focus-visible:outline-2 active:opacity-90 disabled:opacity-50"
            >
              <CircleHelp aria-hidden="true" className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 pb-[calc(6rem+var(--safe-area-bottom))] pr-[calc(1rem+var(--safe-area-right))] pl-[calc(1rem+var(--safe-area-left))]">
        {children}
      </main>
      <BottomNav
        onOpenHelp={() => {
          setHelpOpen(true);
        }}
      />
      <HelpSheet open={helpOpen} onOpenChange={setHelpOpen} />
    </div>
  );
}
