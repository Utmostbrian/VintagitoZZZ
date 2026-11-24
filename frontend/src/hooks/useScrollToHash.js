import { useEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router';
import { prefersReducedMotion } from '@/lib/motion';

/** Estado de navegación con el que un enlace pide llegar a su destino con desplazamiento animado (cambio 37). */
export const SMOOTH_SCROLL_STATE = { smoothScroll: true };

const decodeHash = (hash) => {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return '';
  }
};

/**
 * Baja a la sección del fragmento (/#colecciones) en cada navegación. Espera a que aparezca porque
 * la página de destino se descarga aparte y el desplazamiento propio del router ya pasó. Si el enlace
 * pidió `SMOOTH_SCROLL_STATE`, se anima y, sin fragmento, sube al inicio de la página.
 */
export function useScrollToHash() {
  const { hash, key, state } = useLocation();
  // Atrás y Adelante (POP) traen el estado de la entrada, pero no deben repetir la animación del enlace.
  const smooth = useNavigationType() !== 'POP' && state?.smoothScroll === true;
  useEffect(() => {
    const behavior = smooth && !prefersReducedMotion() ? 'smooth' : 'auto';
    const id = decodeHash(hash);
    if (!id) {
      if (smooth) window.scrollTo({ top: 0, behavior });
      return undefined;
    }
    const scrollToTarget = () => {
      const target = document.getElementById(id);
      target?.scrollIntoView({ behavior });
      return Boolean(target);
    };
    if (scrollToTarget()) return undefined;
    const observer = new MutationObserver(() => scrollToTarget() && observer.disconnect());
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [hash, key, smooth]);
}
