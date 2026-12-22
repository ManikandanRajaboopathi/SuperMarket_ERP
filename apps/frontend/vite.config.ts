import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// VITE_BASE_PATH is set only by the GitHub Pages workflow (/SuperMarket_ERP/).
// Local dev, preview and the permanent regression suites keep the default base '/',
// so existing behaviour is unchanged.
export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
  },
});
