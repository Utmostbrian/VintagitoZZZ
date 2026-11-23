import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';

/** Service worker del mock; solo se arranca con VITE_API_MOCK=true (ver main.jsx). */
export const worker = setupWorker(...handlers);
