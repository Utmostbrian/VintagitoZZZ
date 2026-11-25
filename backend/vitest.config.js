import { defineConfig } from 'vitest/config';

// El primer arranque descarga el binario de mongod para mongodb-memory-server.
export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./test/setupEnv.js'],
    testTimeout: 60_000,
    hookTimeout: 180_000,
  },
});
