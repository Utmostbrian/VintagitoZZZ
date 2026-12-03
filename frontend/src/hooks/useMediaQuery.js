import { useCallback, useSyncExternalStore } from 'react';

/** El corte lg de Tailwind (64rem): bajo él va la maquetación móvil. */
export const BELOW_LG_QUERY = '(width < 64rem)';

/** Si la media query se cumple, al día con los cambios de ancho; sin `matchMedia` (jsdom) se toma como no cumplida. */
export function useMediaQuery(query) {
  const subscribe = useCallback(
    (onChange) => {
      const media = window.matchMedia?.(query);
      media?.addEventListener('change', onChange);
      return () => media?.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => window.matchMedia?.(query).matches ?? false);
}
