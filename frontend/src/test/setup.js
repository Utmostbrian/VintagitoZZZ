import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { File as NodeFile } from 'node:buffer';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { resetDatabase } from '@/mocks/db';
import { server } from '@/mocks/server';

// El parser multipart de undici (request.formData() en los handlers del mock) crea los archivos con
// el File global y solo acepta el de Node; jsdom lo reemplaza. FormData va con él para que coincidan,
// pero el de Node no lee un <form>: sus campos se copian con el FormData de jsdom.
const NodeFormData = (await new Response(new URLSearchParams()).formData()).constructor;
const JsdomFormData = globalThis.FormData;
class FormDataWithFormSupport extends NodeFormData {
  constructor(form) {
    super();
    if (form) for (const [name, value] of new JsdomFormData(form)) this.append(name, value);
  }
}
Object.assign(globalThis, { File: NodeFile, FormData: FormDataWithFormSupport });

// jsdom no trae ResizeObserver ni calcula tamaños: sin medida, los componentes que lo usan quedan en su forma natural.
globalThis.ResizeObserver ??= class {
  observe() {}
  disconnect() {}
};

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetDatabase();
  localStorage.clear();
});
afterAll(() => server.close());
