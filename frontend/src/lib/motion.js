/** Preferencia del sistema de reducir el movimiento; sin `matchMedia` (jsdom) se toma como no pedida. */
export const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
