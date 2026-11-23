import { setupServer } from 'msw/node';
import { handlers } from './handlers';

/** Servidor del mock para las pruebas con Vitest. */
export const server = setupServer(...handlers);
