import { createContext, useEffect, useRef, useState } from 'react';

// Entrada y salida comunes de ventanas y desplegables: solo opacidad, con la duración y curva del tema.
export const PRESENCE_FADE_CLASS = 'transition-opacity starting:opacity-0 data-closing:opacity-0';
// Hot feature (26/11/2026): los menús desplegables suben 8 px mientras aparecen y bajan al cerrarse.
export const PRESENCE_RISE_CLASS =
  'transition-[opacity,translate] starting:translate-y-2 starting:opacity-0 data-closing:translate-y-2 data-closing:opacity-0';

// true mientras un <Presence> que envuelve la ventana la está cerrando: la ventana se desvanece como si su `open` fuera false.
export const ExitingContext = createContext(false);

const canAnimate = () => typeof Element.prototype.getAnimations === 'function';

/**
 * Mantiene montado un elemento que se cierra hasta que termina su transición de salida, para que modales y
 * desplegables no desaparezcan de golpe. `presenceProps` va en el elemento que anima: lo marca con
 * `data-closing` durante la salida y lo vuelve inerte para que no reciba clics ni foco mientras se desvanece.
 */
export function usePresence(open) {
  const ref = useRef(null);
  const [mounted, setMounted] = useState(open);
  // Sin animaciones (jsdom, navegadores viejos) no hay salida que esperar: se desmonta en el mismo render.
  if (open !== mounted && (open || !canAnimate())) setMounted(open);

  useEffect(() => {
    if (open || !mounted) return undefined;
    let active = true;
    const animations = ref.current?.getAnimations({ subtree: true }) ?? [];
    Promise.allSettled(animations.map((animation) => animation.finished)).then(() => active && setMounted(false));
    return () => {
      active = false;
    };
  }, [open, mounted]);

  const closing = mounted && !open;
  return { mounted, presenceProps: { ref, 'data-closing': closing ? '' : undefined, inert: closing || undefined } };
}
