/**
 * F05 test double for `vite-plugin-pwa`.
 *
 * Bundled in place of the real plugin so the QA probe can record exactly which
 * options `apps/web/vite.config.ts` passes to `VitePWA(...)`. It returns an
 * array like the real plugin does (Vite flattens nested plugin arrays), so both
 * `VitePWA({...})` and `...VitePWA({...})` call styles work unchanged.
 */
const calls = (globalThis.__F05_PWA_CALLS__ ||= []);

export function VitePWA(options) {
  calls.push(options);
  return [{ name: 'vite-plugin-pwa', apply: 'build' }];
}

export default VitePWA;
