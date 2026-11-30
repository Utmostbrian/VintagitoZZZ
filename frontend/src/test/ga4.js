import { saveCookieDecision } from '@/lib/analytics';
import { env } from '@/lib/env';

/** ID de medición sintético: ningún test toca una propiedad real de GA4. */
export const GA4_TEST_ID = 'G-TEST000000';

export const gtagScripts = () => document.head.querySelectorAll('script[src^="https://www.googletagmanager.com/gtag/js"]');

/** Llamadas a gtag() que quedaron en dataLayer, como arreglos. */
export const gaCalls = () => (window.dataLayer ?? []).map((call) => [...call]);

/** Parámetros del primer evento `name` enviado a GA4. */
export const gaEvent = (name) => gaCalls().find(([command, eventName]) => command === 'event' && eventName === name)?.[2];

/** Responde el gtag('get', …, 'client_id', callback) como lo haría gtag.js al terminar de cargar. */
export const answerClientIdRequest = (clientId) =>
  gaCalls().find(([command, , field]) => command === 'get' && field === 'client_id')[3](clientId);

/** Acepta el aviso con un ID de medición de prueba, de modo que GA4 se «carga» en jsdom. */
export function acceptGa4() {
  env.ga4MeasurementId = GA4_TEST_ID;
  saveCookieDecision(true);
}

/** Deja el entorno sin GA4 para el test siguiente. */
export function resetGa4() {
  env.ga4MeasurementId = '';
  gtagScripts().forEach((script) => script.remove());
  delete window.gtag;
  delete window.dataLayer;
}
