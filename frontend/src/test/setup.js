import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { File as NodeFile } from 'node:buffer';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { resetDatabase } from '@/mocks/db';
import { server } from '@/mocks/server';

// El parser multipart de undici (request.formData() en los handlers del mock) crea los archivos con
// el File global y solo acepta el de Node; jsdom lo reemplaza. FormData va con él para que coincidan.
// El de Node no lee un <form> (new FormData(form) del buscador del panel): las entradas las toma jsdom.
const NodeFormData = (await new Response(new URLSearchParams()).formData()).constructor;
const JsdomFormData = globalThis.FormData;
class FormDataFromForm extends NodeFormData {
  constructor(form) {
    super();
    if (form) new JsdomFormData(form).forEach((value, name) => this.append(name, value));
  }
}
Object.assign(globalThis, { File: NodeFile, FormData: FormDataFromForm });

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetDatabase();
  localStorage.clear();
});
afterAll(() => server.close());
