import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { File as NodeFile } from 'node:buffer';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { resetDatabase } from '@/mocks/db';
import { server } from '@/mocks/server';

// El parser multipart de undici (request.formData() en los handlers del mock) crea los archivos con
// el File global y solo acepta el de Node; jsdom lo reemplaza. FormData va con él para que coincidan.
const NodeFormData = (await new Response(new URLSearchParams()).formData()).constructor;
Object.assign(globalThis, { File: NodeFile, FormData: NodeFormData });

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetDatabase();
  localStorage.clear();
});
afterAll(() => server.close());
