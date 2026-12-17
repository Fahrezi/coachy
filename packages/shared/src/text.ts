import { z } from 'zod';

/**
 * Untrusted free-text handling (AGENTS.md: free text is untrusted).
 *
 * Control characters are removed because they are invisible transport noise. HTML markup is
 * kept verbatim as plain text: the value is never escaped, parsed or evaluated here, and the
 * UI renders it as text.
 */

const TAB_CODE = 0x09;
const LINE_FEED_CODE = 0x0a;
const C0_MAX = 0x1f;
const DEL_CODE = 0x7f;
const C1_MAX = 0x9f;

/** Remove C0/C1 control characters, keeping `\n` and `\t`. HTML markup is kept as text. */
export function stripControlChars(text: string): string {
  let cleaned = '';

  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    if (!isStrippedControl(code)) {
      cleaned += text[index];
    }
  }

  return cleaned;
}

/**
 * A free-text schema: at most `max` characters, then control characters stripped.
 *
 * A value longer than `max` fails validation instead of being truncated, so the UI can show a
 * readable message; truncation for display or AI payloads is the caller's job.
 */
export function safeTextSchema(max: number): z.ZodType<string> {
  return z.string().max(max).transform(stripControlChars);
}

function isStrippedControl(code: number): boolean {
  if (code === TAB_CODE || code === LINE_FEED_CODE) {
    return false;
  }

  return code <= C0_MAX || (code >= DEL_CODE && code <= C1_MAX);
}
