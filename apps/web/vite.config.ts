import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Tailwind v4 is wired through the first-party Vite plugin (CSS-first config);
// there is no tailwind.config.js and no PostCSS setup.
// Dev only: `/api/*` is proxied to the local Worker (`pnpm dev:api`, port 8787)
// so the browser makes same-origin requests. Production is same-origin too.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': { target: 'http://127.0.0.1:8787', changeOrigin: false },
    },
  },
});
