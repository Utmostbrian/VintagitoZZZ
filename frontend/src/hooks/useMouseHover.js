import { useState } from 'react';

const isTouch = (event) => event.pointerType === 'touch';

/**
 * true mientras un cursor está encima. Un toque no cuenta: el dedo no tiene hover y, tras soltarlo, los eventos de mouse
 * de compatibilidad entran sin salir nunca, así que lo que se detiene con el cursor quedaría detenido para siempre.
 */
export function useMouseHover() {
  const [hovered, setHovered] = useState(false);
  const hoverHandlers = {
    onPointerEnter: (event) => !isTouch(event) && setHovered(true),
    onPointerLeave: (event) => !isTouch(event) && setHovered(false),
  };
  return [hovered, hoverHandlers];
}
