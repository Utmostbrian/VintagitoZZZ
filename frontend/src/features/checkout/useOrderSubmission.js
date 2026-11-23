import { useCallback, useRef, useState } from 'react';
import { useCart } from '@/hooks/useCart';
import { EVENT_NAMES, track } from '@/lib/analytics';
import { createOrder } from '@/services/orderService';

const CONFLICT_STATUS = 409;
const IDLE = { status: 'idle', result: null, error: null };

/**
 * Envío del pedido (TRD 4.1). Un intento es un contenido de carrito: mientras no cambie, la
 * Idempotency-Key se conserva para que el reintento manual tras un fallo de red no duplique el
 * pedido, y begin_checkout se registra una sola vez (CP-05). Nunca reintenta solo. `submit`
 * devuelve los ids retirados del carrito por falta de stock.
 */
export function useOrderSubmission({ items, total, verify, announceLost }) {
  const { clear, removeMany } = useCart();
  const attemptRef = useRef(null);
  const sendingRef = useRef(false);
  const [state, setState] = useState(IDLE);

  const keyForAttempt = useCallback(
    (ids) => {
      const cartSignature = ids.join(',');
      if (attemptRef.current?.cartSignature !== cartSignature) {
        attemptRef.current = { cartSignature, key: crypto.randomUUID() };
        track(EVENT_NAMES.beginCheckout, { prendas: ids, total });
      }
      return attemptRef.current.key;
    },
    [total],
  );

  const submit = useCallback(
    async (customer) => {
      if (sendingRef.current) return [];
      sendingRef.current = true;
      setState({ ...IDLE, status: 'sending' });
      try {
        const lostIds = await verify();
        if (lostIds.length) {
          setState(IDLE);
          return lostIds;
        }
        const ids = items.map((item) => item._id);
        const result = await createOrder({ ids, ...customer, consentimiento: { aceptado: true } }, keyForAttempt(ids));
        attemptRef.current = null;
        clear();
        // TRD 4.3: el enlace lo arma el servidor; el cliente solo lo abre.
        window.open(result.whatsapp_url, '_blank', 'noopener');
        setState({ status: 'done', result, error: null });
        return [];
      } catch (error) {
        if (error.status === CONFLICT_STATUS) {
          const lostIds = error.details?.ids ?? [];
          removeMany(lostIds);
          announceLost(lostIds);
          setState(IDLE);
          return lostIds;
        }
        setState({ status: 'error', result: null, error });
        return [];
      } finally {
        sendingRef.current = false;
      }
    },
    [items, verify, keyForAttempt, clear, removeMany, announceLost],
  );

  return { ...state, submit };
}
