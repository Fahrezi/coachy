# Coachy design system — forms

## THEME

Font: **Plus Jakarta Sans** (self-hosted woff2, weights 400–800).

### Color tokens

| Token | Light | Dark |
| --- | --- | --- |
| `--color-bg` | `#F8F6FC` | `#15121F` |
| `--color-surface` | `#FFFFFF` | `#211C30` |
| `--color-text` | `#1D1830` | `#F2EFFA` |
| `--color-text-muted` | `#625D75` | `#B4ADC9` |
| `--color-primary` | `#6B4FBB` | `#B9A5F5` |
| `--color-on-primary` | `#FFFFFF` | `#1D1240` |
| `--color-primary-soft` | `#EDE7FB` | `#322A4D` |
| `--color-accent` | `#FF9442` | `#FFA45C` |
| `--color-on-accent` | `#2B1400` | `#2B1400` |
| `--color-accent-text` | `#A34700` | `#FFB77D` |
| `--color-border` | `#857D9F` | `#7D7599` |
| `--color-track` | `#DDD6EE` | `#3A3350` |
| `--color-error` | `#B3261E` | `#FFB4AB` |

Light and dark follow the existing `data-theme` preference (explicit Light/Dark or System via `prefers-color-scheme`).

### Type

- Heading: 34px / 800.
- Label: 14px / 700.
- Body: 15px.
- Hint: 13px.

### Spacing, radius and heights

- Page padding and section gap: 24px.
- Gap below labels: 10px.
- Radius: fields 16px, cards 20px, option buttons 14px, primary buttons 18px.
- Height: fields and primary buttons 56px, option buttons 48px.
- Fields: surface color (white in light mode), borderless at rest, visible focus ring, error border in `--color-error`.

## LAYOUT (all forms)

- Header: round back button, `Step X of Y` (multi-step forms only), existing actions on the right (theme and help).
- Segmented progress bar below the header (multi-step forms only).
- Large heading with one short line of description.
- Full-width primary button at the bottom.
- Secondary actions as text links below the primary button.

## FORM RULES (all forms)

- Durations use separate hours / minutes / seconds fields, never clock-of-day inputs. Numeric fields open a numeric keypad. Dates use a date picker.
- Options: up to 4 short options render as buttons; more than 4 render as a dropdown.
- Mark optional fields with `(optional)`.
- Examples and hints must fit the current selection.
- Validate related fields and show errors under the field they belong to.
