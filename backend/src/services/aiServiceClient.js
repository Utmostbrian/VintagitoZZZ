import config from '../config/env.js';
import logger from '../config/logger.js';
import { AppError } from '../utils/AppError.js';

/** Rutas del contrato Core API ↔ servicio de IA (TRD §4.4). */
export const AI_ROUTES = Object.freeze({
  forecast: '/forecast',
  plan: '/assistant/plan',
  answer: '/assistant/answer',
});

const REASON_BY_STATUS = Object.freeze({ 401: 'token_rechazado', 422: 'solicitud_rechazada' });

/** Error 503 común a toda la integración con IA: la tienda y los reportes siguen funcionando (RNF-09). */
export const aiUnavailable = (reason) => new AppError(
  503,
  'IA_NO_DISPONIBLE',
  'El servicio de IA no está disponible en este momento; los reportes siguen funcionando',
  { motivo: reason },
);

const reasonFor = (error) => {
  if (error instanceof AppError) return error.details.motivo;
  return error.name === 'TimeoutError' ? 'timeout' : 'sin_conexion';
};

async function send(route, body, requestId) {
  if (!config.IA_SERVICE_URL) throw aiUnavailable('no_configurado');
  const response = await fetch(new URL(route, config.IA_SERVICE_URL), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Internal-Token': config.AI_SERVICE_TOKEN,
      ...(requestId && { 'X-Request-Id': requestId }),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(config.AI_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw aiUnavailable(REASON_BY_STATUS[response.status] ?? 'error_servicio');
  }
  return response.json().catch(() => {
    throw aiUnavailable('respuesta_invalida');
  });
}

/** POST al servicio de IA con token interno y tiempo límite; cualquier falla se traduce a 503 IA_NO_DISPONIBLE. */
export async function postToAiService(route, body, { requestId } = {}) {
  try {
    return await send(route, body, requestId);
  } catch (error) {
    const reason = reasonFor(error);
    logger.warn({ ruta: route, motivo: reason, req_id: requestId }, 'Llamada al servicio de IA fallida');
    throw error instanceof AppError ? error : aiUnavailable(reason);
  }
}
