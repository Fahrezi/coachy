import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Tailwind v4 is wired through the first-party Vite plugin (CSS-first config);
// there is no tailwind.config.js and no PostCSS setup.
export default defineConfig({
  plugins: [react(), tailwindcss()],
});
