/**
 * PWA configuration for the Running Coach app shell (F05).
 *
 * Everything here is same-origin: the manifest points at local icons, the
 * Workbox navigation fallback is a local file, and the only runtime-caching
 * rule is a `NetworkOnly` passthrough for `/api/*` so API responses (health,
 * and later anything else) are never cached or served offline.
 *
 * This module is imported by `vite.config.ts` only; it is not part of the
 * application bundle.
 */

/** Manifest colors. `theme_color` must match the `<meta name="theme-color">` in index.html. */
export const PWA_THEME_COLOR = '#3e4999';
export const PWA_BACKGROUND_COLOR = '#f3efea';

/** App-shell navigation fallback served from the precache by the service worker. */
export const PWA_NAVIGATE_FALLBACK = '/index.html';

/**
 * Matches a same-origin `/api/*` request URL.
 *
 * Workbox registers a `RegExp` urlPattern through its `RegExpRoute`, which
 * tests the pattern against the full request URL (`url.href`) and only accepts
 * a cross-origin match that starts at index 0. A path-shaped pattern can
 * therefore never match a cross-origin URL, so `/\/api\//` matches same-origin
 * API requests only.
 */
export const PWA_API_URL_PATTERN = /\/api\//;

/**
 * Navigations under `/api/` never receive the SPA shell: Workbox's
 * `NavigationRoute` tests the denylist against `pathname + search`.
 */
export const PWA_API_NAVIGATE_DENYLIST: RegExp[] = [/^\/api\//];

export type PwaManifestIcon = {
  src: string;
  sizes: string;
  type: 'image/png';
  purpose: 'any';
};

export type PwaManifest = {
  name: 'Running Coach';
  short_name: 'Coach';
  description: string;
  start_url: '/';
  scope: '/';
  display: 'standalone';
  theme_color: string;
  background_color: string;
  icons: PwaManifestIcon[];
};

export type PwaRouteMatchContext = {
  url: URL;
  request?: Request;
  sameOrigin?: boolean;
};

export type PwaRuntimeCachingHandler =
  'NetworkOnly' | 'NetworkFirst' | 'CacheFirst' | 'StaleWhileRevalidate';

export type PwaRuntimeCachingRule = {
  urlPattern: RegExp | ((ctx: PwaRouteMatchContext) => boolean);
  handler: PwaRuntimeCachingHandler;
  options?: Record<string, unknown>;
};

export const pwaManifest: PwaManifest = {
  name: 'Running Coach',
  short_name: 'Coach',
  description: 'Personal running coach: training plans, reviews and an offline app shell.',
  start_url: '/',
  scope: '/',
  display: 'standalone',
  theme_color: PWA_THEME_COLOR,
  background_color: PWA_BACKGROUND_COLOR,
  icons: [
    { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
  ],
};

/**
 * Runtime caching for the service worker. The single rule keeps `/api/*` on the
 * network: no cache write, no offline fallback, no background sync.
 */
export const runtimeCaching = [
  {
    urlPattern: PWA_API_URL_PATTERN,
    handler: 'NetworkOnly',
  },
] satisfies PwaRuntimeCachingRule[];

/** The subset of the Workbox `generateSW` options this app configures. */
export type PwaWorkboxOptions = {
  globPatterns: string[];
  navigateFallback: string;
  navigateFallbackDenylist: RegExp[];
  runtimeCaching: PwaRuntimeCachingRule[];
};

/**
 * Workbox `generateSW` options: precache the built app shell (`index.html`,
 * hashed JS and CSS; the manifest icons are added by the plugin's
 * `includeManifestIcons`), serve the SPA shell for navigations, and keep `/api/`
 * out of both the precache and the navigation fallback.
 */
export const pwaWorkboxOptions = {
  globPatterns: ['**/*.{js,css,html,woff2}'],
  navigateFallback: PWA_NAVIGATE_FALLBACK,
  navigateFallbackDenylist: PWA_API_NAVIGATE_DENYLIST,
  runtimeCaching,
} satisfies PwaWorkboxOptions;
