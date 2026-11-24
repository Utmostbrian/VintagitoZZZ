import { useEffect, useRef } from 'react';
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

// Gestos con los que la persona toma el control del desplazamiento.
const USER_SCROLL_EVENTS = ['wheel', 'touchstart', 'keydown', 'pointerdown'];

/**
 * Lleva la sección a su lugar y la sigue mientras crece lo que hay encima (fotos y listas que llegan
 * después): un desplazamiento calcula su destino al empezar y, sin seguirla, terminaría antes de ella.
 */
function followTarget(target, behavior) {
  const align = () => target.scrollIntoView({ behavior });
  const resizeObserver = new ResizeObserver(align);
  const stop = () => {
    resizeObserver.disconnect();
    USER_SCROLL_EVENTS.forEach((type) => window.removeEventListener(type, stop));
  };
  align();
  resizeObserver.observe(document.body);
  USER_SCROLL_EVENTS.forEach((type) => window.addEventListener(type, stop, { passive: true }));
  return stop;
}

/** Deja el foco en el destino sin desplazar: si quedara en el pie, el siguiente Tab volvería a bajar. */
function focusDestination(element) {
  if (!element || element.contains(document.activeElement)) return;
  if (!element.hasAttribute('tabindex')) element.setAttribute('tabindex', '-1');
  element.focus({ preventScroll: true });
}

/**
 * Baja a la sección del fragmento (/#colecciones) en cada navegación. Espera a que aparezca porque
 * la página de destino se descarga aparte y el desplazamiento propio del router ya pasó. Si el enlace
 * pidió `SMOOTH_SCROLL_STATE`, se anima y, sin fragmento, sube al inicio de la página.
 */
export function useScrollToHash() {
  const { pathname, hash, key, state } = useLocation();
  // Atrás y Adelante (POP) traen el estado de la entrada, pero no deben repetir la animación del enlace.
  const smooth = useNavigationType() !== 'POP' && state?.smoothScroll === true;
  const previousPathname = useRef(pathname);
  useEffect(() => {
    // Solo una página recién abierta crece encima de la sección; en la misma página seguirla encadenaría el scroll infinito.
    const follow = smooth && previousPathname.current !== pathname;
    previousPathname.current = pathname;
    const behavior = smooth && !prefersReducedMotion() ? 'smooth' : 'auto';
    const id = decodeHash(hash);
    if (!id) {
      if (smooth) {
        window.scrollTo({ top: 0, behavior });
        focusDestination(document.querySelector('main'));
      }
      return undefined;
    }
    let stopFollowing;
    const reachTarget = () => {
      const target = document.getElementById(id);
      if (!target) return false;
      if (follow) stopFollowing = followTarget(target, behavior);
      else target.scrollIntoView({ behavior });
      if (smooth) focusDestination(target);
      return true;
    };
    if (reachTarget()) return stopFollowing;
    const mutationObserver = new MutationObserver(() => reachTarget() && mutationObserver.disconnect());
    mutationObserver.observe(document.body, { childList: true, subtree: true });
    return () => {
      mutationObserver.disconnect();
      stopFollowing?.();
    };
  }, [pathname, hash, key, smooth]);
}
