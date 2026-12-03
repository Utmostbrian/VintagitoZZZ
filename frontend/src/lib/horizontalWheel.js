// Lo que hay que recorrer para que un roce no cuente como gesto, en px reales.
export const SWIPE_MIN_DISTANCE = 30;
// El trackpad sigue mandando eventos de inercia tras soltar: el gesto termina cuando dejan de llegar.
const WHEEL_GESTURE_END_MS = 200;

/**
 * Deslizamiento con dos dedos en el trackpad (macOS): un gesto, con su inercia, llama una sola vez a onSwipe(1) si los
 * dedos van hacia la izquierda y onSwipe(-1) si van hacia la derecha. Solo toma los eventos que `accepts(event, sentido)`
 * acepta; los demás siguen al navegador (atrás/adelante, scroll). Se escucha fuera de React porque React registra la
 * rueda como pasiva y sin preventDefault el navegador también usa el gesto.
 */
export function listenToHorizontalWheel(target, { onSwipe, accepts = () => true }) {
  let distance = 0;
  let swiped = false;
  let gestureEnd;
  const onWheel = (event) => {
    if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) || !accepts(event, Math.sign(event.deltaX))) return;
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
  target.addEventListener('wheel', onWheel, { passive: false });
  return () => {
    clearTimeout(gestureEnd);
    target.removeEventListener('wheel', onWheel);
  };
}
