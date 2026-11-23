import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { checkAvailability } from '@/services/productService';

export const CartContext = createContext(null);

// TRD §2: el carrito guarda solo el ID de cada prenda y la fecha en que se agregó.
const STORAGE_KEY = 'vtz-carrito';

function readStoredCart() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(stored) ? stored.filter((entry) => typeof entry?.id === 'string') : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [entries, setEntries] = useState(readStoredCart);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // Sin almacenamiento el carrito vive solo durante la visita.
    }
  }, [entries]);

  const has = useCallback((id) => entries.some((entry) => entry.id === id), [entries]);

  // RF-07: una prenda no puede agregarse dos veces.
  const add = useCallback((id) => {
    setEntries((current) => (current.some((entry) => entry.id === id) ? current : [...current, { id, addedAt: new Date().toISOString() }]));
  }, []);

  const remove = useCallback((id) => setEntries((current) => current.filter((entry) => entry.id !== id)), []);
  const removeMany = useCallback((ids) => setEntries((current) => current.filter((entry) => !ids.includes(entry.id))), []);
  const clear = useCallback(() => setEntries([]), []);

  /**
   * RF-08: consulta el stock real y retira lo que ya no está disponible.
   * Devuelve los IDs retirados para que la pantalla los nombre.
   */
  const reconcile = useCallback(async () => {
    const ids = readStoredCart().map((entry) => entry.id);
    if (!ids.length) return [];
    const statuses = await checkAvailability(ids);
    const lost = statuses.filter((status) => status.estado_stock !== 'disponible').map((status) => status.id);
    if (lost.length) removeMany(lost);
    return lost;
  }, [removeMany]);

  const value = useMemo(
    () => ({ ids: entries.map((entry) => entry.id), count: entries.length, has, add, remove, removeMany, clear, reconcile }),
    [entries, has, add, remove, removeMany, clear, reconcile],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
