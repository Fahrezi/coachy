import type { ReactElement, ReactNode } from 'react';

import { UI_TRANSLATION_EN } from '../ui/translation';
import { BottomNav } from './BottomNav';

/**
 * Shared shell: app name in a header, centered main content, and the five-slot bottom dock
 * (Home, Plan, center Update-plan CTA, Progress, More). Padding carries the safe-area insets for
 * notched phones; light/dark follows the token layer.
 */
export function AppShell({ children }: { children: ReactNode }): ReactElement {
  return (
    <div className="flex min-h-dvh flex-col bg-[var(--background)] text-[var(--foreground)] dark:bg-[var(--background)] dark:text-[var(--foreground)]">
      <header className="border-b border-[var(--border)] bg-[var(--card)] pt-[calc(0.75rem+var(--safe-area-top))] pr-[calc(1rem+var(--safe-area-right))] pb-3 pl-[calc(1rem+var(--safe-area-left))]">
        <div className="mx-auto w-full max-w-3xl">
          <span className="text-base font-semibold">{UI_TRANSLATION_EN.common.appName}</span>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 pb-[calc(6rem+var(--safe-area-bottom))] pr-[calc(1rem+var(--safe-area-right))] pl-[calc(1rem+var(--safe-area-left))]">
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
