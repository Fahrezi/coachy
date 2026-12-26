import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

import { pwaManifest, pwaWorkboxOptions } from './src/pwa/pwaConfig';

const srcPath = decodeURIComponent(new URL('./src', import.meta.url).pathname).replace(
  /^\/([A-Za-z]:)/,
  '$1',
);

// Tailwind v4 is wired through the first-party Vite plugin (CSS-first config);
// there is no tailwind.config.js and no PostCSS setup.
// Dev only: `/api/*` is proxied to the local Worker (`pnpm dev:api`, port 8787)
// so the browser makes same-origin requests. Production is same-origin too.
// PWA: `VitePWA` writes `manifest.webmanifest` and `sw.js` to `dist/` on build
// and injects the service-worker registration into the built `index.html` only.
// `devOptions.enabled: false` keeps the service worker out of the dev server.
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      devOptions: { enabled: false },
      manifest: pwaManifest,
      workbox: pwaWorkboxOptions,
    }),
  ],
  resolve: {
    alias: {
      '@': srcPath,
    },
  },
  server: {
    proxy: {
      '/api': { target: 'http://127.0.0.1:8787', changeOrigin: false },
    },
  },
});
