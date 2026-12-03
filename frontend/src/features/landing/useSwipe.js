import { useCallback, useLayoutEffect, useRef } from 'react';

// En px reales: un toque con temblor no cambia de tarjeta ni le quita el clic al enlace.
const SWIPE_MIN_DISTANCE = 30;
// El trackpad sigue mandando eventos de inercia tras soltar: el gesto termina cuando dejan de llegar.
const WHEEL_GESTURE_END_MS = 200;

/**
 * Deslizamiento con dos dedos en el trackpad (macOS): un gesto, con su inercia, mueve una sola tarjeta. Se escucha
 * fuera de React porque React registra la rueda como pasiva y sin preventDefault el navegador lo toma como atrás/adelante.
 */
function listenToHorizontalWheel(element, onSwipe) {
  let distance = 0;
  let swiped = false;
  let gestureEnd;
  const onWheel = (event) => {
    if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
    event.preventDefault();
    clearTimeout(gestureEnd);
    gestureEnd = setTimeout(() => {
      distance = 0;
      swiped = false;
    }, WHEEL_GESTURE_END_MS);
    distance += event.deltaX;
    if (swiped || Math.abs(distance) < SWIPE_MIN_DISTANCE) return;
    swiped = true;
    onSwipe(Math.sign(distance));
  };
  element.addEventListener('wheel', onWheel, { passive: false });
  return () => {
    clearTimeout(gestureEnd);
    element.removeEventListener('wheel', onWheel);
  };
}

/**
 * Deslizamiento horizontal con el dedo, el mouse o el trackpad: llama a onSwipe(1) hacia la izquierda y onSwipe(-1) hacia la
 * derecha, y anula el clic que el mismo gesto dispara al soltar sobre un enlace. El arrastre nativo de enlaces e
 * imágenes queda anulado: si no, el navegador cancela los eventos de puntero del mouse a mitad del gesto.
 */
export function useSwipe(onSwipe) {
  const startX = useRef(null);
  const swiped = useRef(false);
  const latestOnSwipe = useRef(onSwipe);
  useLayoutEffect(() => {
    latestOnSwipe.current = onSwipe;
  });
  const listenToWheel = useCallback((element) => element && listenToHorizontalWheel(element, (step) => latestOnSwipe.current(step)), []);

  return {
    ref: listenToWheel,
    onPointerDown: (event) => {
      startX.current = event.clientX;
      swiped.current = false;
    },
    onPointerUp: (event) => {
      if (startX.current === null) return;
      const distance = event.clientX - startX.current;
      startX.current = null;
      if (Math.abs(distance) < SWIPE_MIN_DISTANCE) return;
      swiped.current = true;
      onSwipe(distance < 0 ? 1 : -1);
    },
    onPointerCancel: () => {
      startX.current = null;
    },
    onDragStart: (event) => event.preventDefault(),
    // Un deslizamiento táctil no dispara clic y la marca queda puesta: un clic sin puntero (detail 0, teclado o lector de
    // pantalla) nunca es el del gesto.
    onClickCapture: (event) => {
      const fromSwipe = swiped.current && event.detail > 0;
      swiped.current = false;
      if (fromSwipe) event.preventDefault();
    },
  };
}
