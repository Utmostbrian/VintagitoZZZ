import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { googleSiteVerification } from './scripts/googleSiteVerification.js';

// El seed vive en la raíz del monorepo para que backend y frontend lean los mismos datos.
const seedDir = path.resolve(import.meta.dirname, '../seed');

export default defineConfig({
  plugins: [react(), tailwindcss(), googleSiteVerification()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
      '@seed': seedDir,
    },
  },
  server: {
    host: true,
    allowedHosts: true,
    port: 5173,
    fs: { allow: [import.meta.dirname, seedDir] },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    css: false,
  },
});
