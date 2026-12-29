import { CircleHelp } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactElement } from 'react';

import { glossaryTerm, type GlossaryTermId } from '../../ui/glossary';
import { formatUiText, UI_TRANSLATION_EN } from '../../ui/translation';
import { cn } from '../../lib/utils';
import { Button } from './button';
import { Popover, PopoverAnchor, PopoverContent } from './popover';

/** Desktop pointer users see the explanation after this short pause; focus opens at once. */
export const INFO_TIP_HOVER_DELAY_MS = 800;

export interface InfoTipProps {
  readonly term: GlossaryTermId;
  /** Accessible-name override; defaults to the glossary label. */
  readonly label?: string;
  readonly className?: string;
}

/**
 * Small help button that explains a running term. Keyboard focus opens immediately, mouse hover
 * opens after 800 ms, and click/tap toggles the explanation for touch users. Escape and an
 * outside click close it; the explanation is always plain text.
 */
export function InfoTip({ term, label, className }: InfoTipProps): ReactElement {
  const entry = glossaryTerm(term);
  const contentId = useId();
  const [open, setOpen] = useState(false);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointerDown = useRef(false);

  useEffect(() => {
    return () => {
      if (hoverTimer.current !== null) {
        clearTimeout(hoverTimer.current);
      }
    };
  }, []);

  function clearHoverTimer(): void {
    if (hoverTimer.current !== null) {
      clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
    }
  }

  const accessibleLabel = formatUiText(UI_TRANSLATION_EN.common.infoTipLabel, {
    term: label ?? entry.label,
  });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={accessibleLabel}
          aria-expanded={open}
          aria-controls={open ? contentId : undefined}
          onPointerDown={() => {
            pointerDown.current = true;
          }}
          onPointerEnter={(event) => {
            if (event.pointerType !== 'mouse') {
              return;
            }
            clearHoverTimer();
            hoverTimer.current = setTimeout(() => {
              setOpen(true);
            }, INFO_TIP_HOVER_DELAY_MS);
          }}
          onPointerLeave={(event) => {
            if (event.pointerType !== 'mouse') {
              return;
            }
            clearHoverTimer();
            setOpen(false);
          }}
          onFocus={() => {
            if (!pointerDown.current) {
              setOpen(true);
            }
          }}
          onBlur={() => {
            pointerDown.current = false;
            setOpen(false);
          }}
          onClick={() => {
            pointerDown.current = false;
            setOpen((value) => !value);
          }}
          className={cn(
            'shrink-0 text-[var(--muted-foreground)] focus-visible:outline-2 active:opacity-90 disabled:opacity-50',
            className,
          )}
        >
          <CircleHelp aria-hidden="true" className="h-4 w-4" />
        </Button>
      </PopoverAnchor>
      <PopoverContent
        id={contentId}
        role="tooltip"
        sideOffset={4}
        className="w-64 max-w-[calc(100vw-2rem)] p-3"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
        }}
      >
        <p className="text-sm font-medium text-[var(--popover-foreground)]">{entry.label}</p>
        <p className="mt-1 text-sm text-[var(--popover-foreground)]">{entry.short}</p>
      </PopoverContent>
    </Popover>
  );
}
