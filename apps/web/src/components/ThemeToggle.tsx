import { Monitor, Moon, Sun } from 'lucide-react';
import { useEffect, useSyncExternalStore, type ReactElement } from 'react';

import { cn } from '../lib/utils';
import {
  THEME_PREFERENCES,
  getThemePreference,
  initializeThemePreference,
  setThemePreference,
  subscribeThemePreference,
  type ThemePreference,
} from '../ui/themePreference';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';

const TEXT = UI_TRANSLATION_EN.settings;

const THEME_LABELS: Readonly<Record<ThemePreference, string>> = {
  light: TEXT.themeLight,
  dark: TEXT.themeDark,
  system: TEXT.themeSystem,
};

function ThemeIcon({ preference, className }: { readonly preference: ThemePreference; readonly className?: string }): ReactElement {
  if (preference === 'light') {
    return <Sun aria-hidden="true" className={cn('h-[1.375rem] w-[1.375rem]', className)} />;
  }
  if (preference === 'dark') {
    return <Moon aria-hidden="true" className={cn('h-[1.375rem] w-[1.375rem]', className)} />;
  }
  return <Monitor aria-hidden="true" className={cn('h-[1.375rem] w-[1.375rem]', className)} />;
}

function useThemePreference(): readonly [ThemePreference, (value: ThemePreference) => void] {
  const preference = useSyncExternalStore(
    subscribeThemePreference,
    getThemePreference,
    () => 'system' as ThemePreference,
  );

  useEffect(() => {
    initializeThemePreference();
  }, []);

  return [
    preference,
    (value: ThemePreference) => {
      setThemePreference(value);
    },
  ] as const;
}

function ThemeRadioGroup({
  preference,
  onChange,
  disabled = false,
}: {
  readonly preference: ThemePreference;
  readonly onChange: (value: ThemePreference) => void;
  readonly disabled?: boolean;
}): ReactElement {
  return (
    <RadioGroup
      value={preference}
      onValueChange={(value) => {
        if (value === 'system' || value === 'light' || value === 'dark') {
          onChange(value);
        }
      }}
      aria-label={TEXT.themeLegend}
      className="gap-1"
    >
      {THEME_PREFERENCES.map((option) => (
        <div key={option} className="flex min-h-11 items-center gap-3 rounded-md px-2 hover:bg-[var(--muted)]">
          <RadioGroupItem
            value={option}
            id={`theme-option-${option}`}
            aria-label={formatUiText(TEXT.themeOptionLabel, { theme: THEME_LABELS[option] })}
            disabled={disabled}
          />
          <Label htmlFor={`theme-option-${option}`} className="flex flex-1 cursor-pointer items-center gap-2 text-sm">
            <ThemeIcon preference={option} className="h-4 w-4 text-[var(--muted-foreground)]" />
            {THEME_LABELS[option]}
          </Label>
        </div>
      ))}
    </RadioGroup>
  );
}

/** Header theme control: one icon button opening a Light / Dark / System selector. */
export function ThemeToggle(): ReactElement {
  const [preference, setPreference] = useThemePreference();

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={formatUiText(TEXT.themeToggleLabel, {
            theme: THEME_LABELS[preference],
          })}
          aria-haspopup="dialog"
        >
          <ThemeIcon preference={preference} />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-60">
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold text-[var(--foreground)]">{TEXT.themeLegend}</p>
          <p className="text-sm text-[var(--muted-foreground)]">{TEXT.themeHint}</p>
          <ThemeRadioGroup preference={preference} onChange={setPreference} />
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** Settings Appearance control: same persisted Light / Dark / System preference, inline. */
export function ThemeSelector(): ReactElement {
  const [preference, setPreference] = useThemePreference();

  return <ThemeRadioGroup preference={preference} onChange={setPreference} />;
}
