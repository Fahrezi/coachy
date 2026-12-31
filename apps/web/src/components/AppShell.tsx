import { ArrowLeft, CircleHelp } from 'lucide-react';
import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { UI_TRANSLATION_EN } from '../ui/translation';
import { BottomNav } from './BottomNav';
import { HelpSheet } from './HelpSheet';
import { ThemeToggle } from './ThemeToggle';
import { Button } from './ui/button';

/**
 * Shared shell: app name and a terms-guide button in the header, centered main content, and the
 * five-slot bottom dock (Home, Plan, center Update-plan CTA, Progress, More). Padding carries the
 * safe-area insets for notched phones; light/dark follows the token layer. On `/onboarding` the
 * bottom dock is hidden and the header shows a Dashboard back button instead of the app name.
 */
export function AppShell({ children }: { children: ReactNode }): ReactElement {
  const [helpOpen, setHelpOpen] = useState(false);
  const nav = UI_TRANSLATION_EN.nav;
  const location = useLocation();
  const navigate = useNavigate();
  const isOnboarding = location.pathname === '/onboarding';
  const mainRef = useRef<HTMLElement>(null);
  const initialRoute = useRef(true);

  useEffect(() => {
    const heading = (mainRef.current?.querySelector('h1')?.textContent ?? '')
      .replace(/\s+/g, ' ')
      .trim();
    document.title =
      heading === ''
        ? UI_TRANSLATION_EN.common.appName
        : `${heading} — ${UI_TRANSLATION_EN.common.appName}`;

    if (initialRoute.current) {
      initialRoute.current = false;
      return;
    }

    mainRef.current?.focus({ preventScroll: true });
  }, [location.pathname]);

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--background)] text-[var(--foreground)]">
      <a
        href="#main-content"
        className="sr-only min-h-11 focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-md focus:border focus:border-[var(--input)] focus:bg-[var(--card)] focus:px-4 focus:text-base focus:font-semibold focus:text-[var(--foreground)] focus:outline-2 focus:outline-offset-2 focus:outline-[var(--ring)] focus-visible:outline-2 active:opacity-90"
      >
        {UI_TRANSLATION_EN.common.skipToContent}
      </a>
      <header className="border-b border-[var(--border)] bg-[var(--card)] pt-[calc(0.75rem+var(--safe-area-top))] pr-[calc(1rem+var(--safe-area-right))] pb-3 pl-[calc(1rem+var(--safe-area-left))]">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-2">
          {isOnboarding ? (
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                aria-label={UI_TRANSLATION_EN.common.backLabel}
                onClick={() => {
                  navigate('/');
                }}
                className="focus-visible:outline-2 active:opacity-90 disabled:opacity-50"
              >
                <ArrowLeft aria-hidden="true" className="h-5 w-5" />
              </Button>
              <span className="text-base font-semibold">{nav.dashboard}</span>
            </div>
          ) : (
            <span className="text-base font-semibold">{UI_TRANSLATION_EN.common.appName}</span>
          )}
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
      <main
        id="main-content"
        ref={mainRef}
        tabIndex={-1}
        className={`mx-auto w-full max-w-3xl flex-1 px-4 py-6 pr-[calc(1rem+var(--safe-area-right))] pl-[calc(1rem+var(--safe-area-left))] ${
          isOnboarding
            ? 'pb-[calc(1.5rem+var(--safe-area-bottom))]'
            : 'pb-[calc(6rem+var(--safe-area-bottom))]'
        }`}
      >
        {children}
      </main>
      {isOnboarding ? null : (
        <BottomNav
          onOpenHelp={() => {
            setHelpOpen(true);
          }}
        />
      )}
      <HelpSheet open={helpOpen} onOpenChange={setHelpOpen} />
    </div>
  );
}
