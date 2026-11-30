import { useEffect, useState } from 'react';
import { useMouseHover } from '@/hooks/useMouseHover';

/** Tiempo que cada tarjeta queda en su lugar antes de que el carrusel avance solo. */
export const AUTOPLAY_INTERVAL_MS = 2500;

/**
 * Llama a advance cada AUTOPLAY_INTERVAL_MS mientras enabled, y devuelve los handlers que lo detienen. Se detiene solo
 * con el cursor encima (pedido del responsable, 24/11/2026) o con foco de teclado, que la rotación movería de lugar
 * (WCAG 2.2.2). El foco que deja un clic o un toque no la detiene. advance debe ser estable: si cambia, el intervalo
 * vuelve a empezar.
 */
export function useAutoplay(advance, enabled) {
  const [hovered, hoverHandlers] = useMouseHover();
  const [focused, setFocused] = useState(false);
  const running = enabled && !hovered && !focused;

  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(advance, AUTOPLAY_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [running, advance]);

  return {
    ...hoverHandlers,
    onFocus: (event) => setFocused(event.target.matches(':focus-visible')),
    onBlur: (event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
    },
  };
}
