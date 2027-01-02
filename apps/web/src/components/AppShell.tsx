import { ArrowLeft, CircleHelp } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { FormHeaderProvider, type FormHeaderState } from '../ui/formHeader';
import { UI_TRANSLATION_EN } from '../ui/translation';
import { BottomNav } from './BottomNav';
import { HelpSheet } from './HelpSheet';
import { ThemeToggle } from './ThemeToggle';
import { Button } from './ui/button';

const PAGE_EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

/**
 * Shared shell: app name and a terms-guide button in the header, centered main content, and the
 * five-slot bottom dock (Home, Plan, center Update-plan CTA, Progress, More). Padding carries the
 * safe-area insets for notched phones; light/dark follows the token layer. On `/onboarding` the
 * bottom dock is hidden and the header shows a Dashboard back button instead of the app name.
 */
export function AppShell({ children }: { children: ReactNode }): ReactElement {
  const [formHeader, setFormHeader] = useState<FormHeaderState | null>(null);

  return (
    <FormHeaderProvider state={formHeader} setState={setFormHeader}>
      <AppShellContent formHeader={formHeader}>{children}</AppShellContent>
    </FormHeaderProvider>
  );
}

function AppShellContent({
  formHeader,
  children,
}: {
  readonly formHeader: FormHeaderState | null;
  readonly children: ReactNode;
}): ReactElement {
  const [helpOpen, setHelpOpen] = useState(false);
  const nav = UI_TRANSLATION_EN.nav;
  const location = useLocation();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const isOnboarding = location.pathname === '/onboarding';
  const mainRef = useRef<HTMLElement>(null);
  const initialRoute = useRef(true);
  const backAction = formHeader?.onBack ?? (() => navigate('/'));
  const pageInitial = initialRoute.current
    ? false
    : reduceMotion === true
      ? { opacity: 0 }
      : { opacity: 0, y: 6 };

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
      <header
        className={`border-b border-[var(--border)] bg-[var(--card)] pt-[calc(0.75rem+var(--safe-area-top))] pb-3 ${
          isOnboarding
            ? 'pr-[calc(1.5rem+var(--safe-area-right))] pl-[calc(1.5rem+var(--safe-area-left))]'
            : 'pr-[calc(1rem+var(--safe-area-right))] pl-[calc(1rem+var(--safe-area-left))]'
        }`}
      >
        <div className="mx-auto grid w-full max-w-3xl grid-cols-[auto_1fr_auto] items-center gap-2">
          {isOnboarding ? (
            <Button
              variant="ghost"
              size="icon"
              aria-label={UI_TRANSLATION_EN.common.backLabel}
              onClick={backAction}
              className="rounded-full border border-[var(--color-border)] bg-[var(--card)] text-[var(--color-text)] focus-visible:outline-2 active:opacity-90 disabled:opacity-50"
            >
              <ArrowLeft aria-hidden="true" className="h-5 w-5" />
            </Button>
          ) : (
            <span className="text-base font-semibold">{UI_TRANSLATION_EN.common.appName}</span>
          )}
          <div className="flex min-w-0 items-center justify-center px-2">
            {isOnboarding && formHeader?.stepLabel !== undefined ? (
              <span className="truncate text-[length:var(--font-size-label)] font-bold text-[var(--color-text)]">
                {formHeader.stepLabel}
              </span>
            ) : null}
          </div>
          <div className="flex items-center justify-self-end gap-1">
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
              <CircleHelp aria-hidden="true" className="h-[1.375rem] w-[1.375rem]" />
            </Button>
          </div>
        </div>
      </header>
      <main
        id="main-content"
        ref={mainRef}
        tabIndex={-1}
        className={`mx-auto w-full max-w-3xl flex-1 ${
          isOnboarding
            ? 'flex flex-col px-[calc(1.5rem+var(--safe-area-left))] pr-[calc(1.5rem+var(--safe-area-right))] pt-4 pb-[calc(1.5rem+var(--safe-area-bottom))]'
            : 'px-4 py-6 pr-[calc(1rem+var(--safe-area-right))] pl-[calc(1rem+var(--safe-area-left))] pb-[calc(6rem+var(--safe-area-bottom))]'
        }`}
      >
        <motion.div
          key={location.pathname}
          className="flex min-h-full w-full flex-1 flex-col"
          initial={pageInitial}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: PAGE_EASE_OUT }}
        >
          {children}
        </motion.div>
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
