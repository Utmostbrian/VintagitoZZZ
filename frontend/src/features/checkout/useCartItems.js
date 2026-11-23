import { useCallback, useEffect, useMemo } from 'react';
import { useToast } from '@/components/ui/Toast';
import { useAsync } from '@/hooks/useAsync';
import { useCart } from '@/hooks/useCart';
import { getProduct } from '@/services/productService';

/**
 * Carga la ficha de cada prenda del carrito y verifica su stock al abrir (RF-08). Una ficha que
 * ya no existe (404) no tumba la pantalla: la verificación de stock la retira del carrito.
 */
async function loadCartProducts(ids, reconcile) {
  const results = await Promise.allSettled(ids.map(getProduct));
  const loaded = results.filter((result) => result.status === 'fulfilled').map((result) => result.value);
  if (ids.length && !loaded.length) throw results[0].reason;
  const lostIds = await reconcile();
  return { productsById: new Map(loaded.map((product) => [product._id, product])), lostIds };
}

function lostItemsMessage(titles) {
  if (!titles.length) return 'Una prenda de tu carrito ya no está disponible y la retiramos.';
  return `Ya no está disponible y la retiramos de tu carrito: ${titles.join(', ')}.`;
}

/** Prendas del carrito con su total, y la verificación de stock que anuncia lo retirado (RF-08, RNF-04). */
export function useCartItems() {
  const { ids, reconcile } = useCart();
  const { notify } = useToast();
  // Las fichas se piden una vez al abrir; después el carrito solo se achica, sin volver a pedirlas.
  const { status, data, reload } = useAsync(() => loadCartProducts(ids, reconcile), []);

  const announceLost = useCallback(
    (lostIds) => {
      if (!lostIds.length) return;
      const titles = lostIds.map((id) => data?.productsById.get(id)?.titulo).filter(Boolean);
      notify(lostItemsMessage(titles));
    },
    [data, notify],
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
  return { status, items, total, reload, verify, announceLost };
}
