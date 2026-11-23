import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useAsync } from '@/hooks/useAsync';
import { useCart } from '@/hooks/useCart';
import { getProduct } from '@/services/productService';

const NOT_FOUND_STATUS = 404;

/** Un 404 lo retira la verificación de stock (RF-08); otro fallo tumba la carga para no armar el pedido sin esa prenda. */
async function loadCartProducts(ids, reconcile) {
  const results = await Promise.allSettled(ids.map(getProduct));
  const failure = results.find((result) => result.status === 'rejected' && result.reason?.status !== NOT_FOUND_STATUS);
  if (failure) throw failure.reason;
  const loaded = results.filter((result) => result.status === 'fulfilled').map((result) => result.value);
  const lostIds = await reconcile();
  return { productsById: new Map(loaded.map((product) => [product._id, product])), lostIds };
}

/** Una prenda que dio 404 no tiene título: se cuenta para que el aviso no omita ninguna (RF-08). */
function lostItemsMessage(titles, lostCount) {
  const untitledCount = lostCount - titles.length;
  if (!titles.length) {
    return lostCount === 1
      ? 'Una prenda de tu carrito ya no está disponible y la retiramos.'
      : `${lostCount} prendas de tu carrito ya no están disponibles y las retiramos.`;
  }
  const untitled = untitledCount === 1 ? ['otra prenda'] : untitledCount > 1 ? [`otras ${untitledCount} prendas`] : [];
  return `Ya no está disponible y la retiramos de tu carrito: ${[...titles, ...untitled].join(', ')}.`;
}

/** Prendas del carrito con su total, y la verificación de stock que anuncia lo retirado con `announce` (RF-08, RNF-04). */
export function useCartItems(announce) {
  const { ids, reconcile } = useCart();
  const idsRef = useRef(ids);
  useEffect(() => {
    idsRef.current = ids;
  });
  // Quitar prendas no vuelve a pedir las fichas; agregar una (desde las recomendadas) sí, porque falta la suya.
  const { status, data, reload } = useAsync(() => loadCartProducts(idsRef.current, reconcile), []);
  // Clave por fichas faltantes, no booleana: una prenda agregada durante otra recarga también se pide.
  const unloadedIdsKey = data ? ids.filter((id) => !data.productsById.has(id)).join(',') : '';
  useEffect(() => {
    if (unloadedIdsKey) reload();
  }, [unloadedIdsKey, reload]);

  const announceLost = useCallback(
    (lostIds) => {
      if (!lostIds.length) return;
      const titles = lostIds.map((id) => data?.productsById.get(id)?.titulo).filter(Boolean);
      announce(lostItemsMessage(titles, lostIds.length));
    },
    [data, announce],
  );

  useEffect(() => {
    if (data) announceLost(data.lostIds);
  }, [data, announceLost]);

  const verify = useCallback(async () => {
    const lostIds = await reconcile();
    announceLost(lostIds);
    return lostIds;
  }, [reconcile, announceLost]);

  const items = useMemo(() => ids.map((id) => data?.productsById.get(id)).filter(Boolean), [ids, data]);
  const total = items.reduce((sum, item) => sum + item.precio, 0);
  return { status, items, total, verify, announceLost };
}
