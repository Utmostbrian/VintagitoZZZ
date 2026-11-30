import { useCallback, useRef, useState } from 'react';
import { useCart } from '@/hooks/useCart';
import { EVENT_NAMES, orderAttribution, track } from '@/lib/analytics';
import { createOrder } from '@/services/orderService';

const CONFLICT_STATUS = 409;
const IDLE = { status: 'idle', result: null, error: null };

/** La Idempotency-Key y begin_checkout duran lo que el contenido del carrito, para que el reintento manual no duplique el pedido (TRD 4.1, CP-05). */
export function useOrderSubmission({ items, verify, announceLost }) {
  const { clear, removeMany } = useCart();
  const attemptRef = useRef(null);
  const sendingRef = useRef(false);
  const [state, setState] = useState(IDLE);

  const keyForAttempt = useCallback(
    (ids) => {
      const cartSignature = ids.join(',');
      if (attemptRef.current?.cartSignature !== cartSignature) {
        attemptRef.current = { cartSignature, key: crypto.randomUUID() };
        track(EVENT_NAMES.beginCheckout, { products: items });
      }
      return attemptRef.current.key;
    },
    [items],
  );

  const submit = useCallback(
    async (customer) => {
      if (sendingRef.current) return [];
      sendingRef.current = true;
      setState({ ...IDLE, status: 'sending' });
      try {
        const ids = items.map((item) => item._id);
        // Un intento pendiente pudo crear el pedido y reservar las prendas: verificar ahora las daría por perdidas.
        const isRetry = attemptRef.current?.cartSignature === ids.join(',');
        const lostIds = isRetry ? [] : await verify();
        if (lostIds.length) {
          setState(IDLE);
          return lostIds;
        }
        const result = await createOrder({ ids, ...customer, consentimiento: { aceptado: true }, ...orderAttribution() }, keyForAttempt(ids));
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

  // La clave del intento se conserva: el carrito no cambió y un reintento no debe duplicar el pedido.
  const dismissError = useCallback(() => setState(IDLE), []);

  return { ...state, submit, dismissError };
}
