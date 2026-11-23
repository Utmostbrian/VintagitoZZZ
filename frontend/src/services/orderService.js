import { apiRequest } from './apiClient';

/**
 * Crea el pedido y reserva las prendas (TRD 4.1). La misma `idempotencyKey` en un
 * reintento manual devuelve el pedido ya creado en vez de duplicarlo.
 */
export const createOrder = (order, idempotencyKey) =>
  apiRequest('/api/pedidos', {
    method: 'POST',
    body: order,
    headers: { 'Idempotency-Key': idempotencyKey },
  });
