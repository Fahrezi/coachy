/**
 * F03 DOM probe entry. Bundled by esbuild (see tests/f03/helpers.mjs) and run
 * under Node. Creates a jsdom document, exports the DOM globals React needs,
 * then renders the real apps/web route tree and prints one JSON report.
 */
import process from 'node:process';
import { JSDOM } from 'jsdom';

const dom = new JSDOM('<!doctype html><html><body></body></html>', {
  url: 'http://localhost/',
  pretendToBeVisual: true,
});

const { window } = dom;
const { document } = window;

const DOM_GLOBALS = [
  'window',
  'document',
  'navigator',
  'location',
  'history',
  'localStorage',
  'sessionStorage',
  'getComputedStyle',
  'requestAnimationFrame',
  'cancelAnimationFrame',
  'MutationObserver',
  'Event',
  'CustomEvent',
  'MouseEvent',
  'KeyboardEvent',
  'FocusEvent',
  'InputEvent',
  'Node',
  'Element',
  'HTMLElement',
  'HTMLAnchorElement',
  'HTMLButtonElement',
  'HTMLDivElement',
  'HTMLHeadingElement',
  'HTMLInputElement',
  'HTMLParagraphElement',
  'HTMLSpanElement',
  'HTMLUListElement',
  'HTMLLIElement',
  'HTMLFormElement',
  'HTMLTemplateElement',
  'SVGElement',
  'Text',
  'Comment',
  'DocumentFragment',
  'DOMParser',
  'XMLSerializer',
  'NodeFilter',
  'CSSStyleDeclaration',
  'DOMRect',
  'Range',
  'Selection',
];

for (const key of DOM_GLOBALS) {
  const value = window[key];
  if (value === undefined) continue;
  Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
}

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

try {
  const { runScenarios } = await import('./scenarios.tsx');
  const report = await runScenarios({ window, document });
  const payload = `\n__F03_PROBE_START__\n${JSON.stringify(report)}\n__F03_PROBE_END__\n`;
  // jsdom keeps timers alive; exit explicitly once the report is flushed.
  process.stdout.write(payload, () => process.exit(0));
} catch (error) {
  process.stderr.write(`PROBE_ERROR: ${error?.stack ?? String(error)}\n`, () => process.exit(1));
}
