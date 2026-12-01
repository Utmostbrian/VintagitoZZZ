import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { buildRobotsTxt } from './scripts/deployConfig.js';
import { googleSiteVerification } from './scripts/googleSiteVerification.js';

// El seed vive en la raíz del monorepo para que backend y frontend lean los mismos datos.
const seedDir = path.resolve(import.meta.dirname, '../seed');

// robots.txt se genera en el build porque su línea Sitemap necesita la URL pública del entorno (VITE_SITE_URL)
// y porque fuera de producción (VERCEL_ENV, que Vercel define en cada build) cierra todo el sitio.
function robotsTxt() {
  let siteUrl;
  return {
    name: 'robots-txt',
    apply: 'build',
    configResolved(config) {
      siteUrl = config.env.VITE_SITE_URL;
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: buildRobotsTxt(siteUrl, process.env.VERCEL_ENV) });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), robotsTxt(), googleSiteVerification()],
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
