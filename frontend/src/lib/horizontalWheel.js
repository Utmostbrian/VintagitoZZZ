// Lo que hay que recorrer para que un roce no cuente como gesto, en px reales.
export const SWIPE_MIN_DISTANCE = 30;
// El trackpad manda un evento por cuadro (unos 16 ms): una pausa más larga es otro gesto.
const GESTURE_GAP_MS = 100;
// La inercia solo frena. Si la velocidad ya había bajado a menos de la mitad de su máximo y vuelve a subir más de
// 1,5 veces, los dedos tocaron el trackpad otra vez: es un gesto nuevo aunque los eventos no hayan parado.
const DECAYED_SPEED_RATIO = 0.5;
const NEW_GESTURE_ACCELERATION = 1.5;

/**
 * Deslizamiento con dos dedos en el trackpad (macOS): cada gesto, con su inercia, llama una sola vez a onSwipe(1) si los
 * dedos van hacia la izquierda y onSwipe(-1) si van hacia la derecha, y se puede deslizar varias veces seguidas. Solo
 * toma los eventos que `accepts(event, sentido)` acepta; los demás siguen al navegador (atrás/adelante, scroll). Se
 * escucha fuera de React porque React registra la rueda como pasiva y sin preventDefault el navegador también usa el gesto.
 */
export function listenToHorizontalWheel(target, { onSwipe, accepts = () => true }) {
  const gesture = { distance: 0, swiped: false, lastTime: -Infinity, lastSpeed: 0, peakSpeed: 0 };

  // Velocidad y no recorrido: con la página ocupada el navegador junta eventos y el recorrido de uno se duplica.
  const startsNewGesture = (event, speed) =>
    event.timeStamp - gesture.lastTime > GESTURE_GAP_MS ||
    (gesture.lastSpeed < gesture.peakSpeed * DECAYED_SPEED_RATIO && speed > gesture.lastSpeed * NEW_GESTURE_ACCELERATION);

  const onWheel = (event) => {
    if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) || !accepts(event, Math.sign(event.deltaX))) return;
    event.preventDefault();
    const speed = Math.abs(event.deltaX) / Math.max(event.timeStamp - gesture.lastTime, 1);
    if (startsNewGesture(event, speed)) Object.assign(gesture, { distance: 0, swiped: false, peakSpeed: 0 });
    gesture.lastTime = event.timeStamp;
    gesture.lastSpeed = speed;
    gesture.peakSpeed = Math.max(gesture.peakSpeed, speed);
    gesture.distance += event.deltaX;
    if (gesture.swiped || Math.abs(gesture.distance) < SWIPE_MIN_DISTANCE) return;
    gesture.swiped = true;
    onSwipe(Math.sign(gesture.distance));
  };

  target.addEventListener('wheel', onWheel, { passive: false });
  return () => target.removeEventListener('wheel', onWheel);
}
