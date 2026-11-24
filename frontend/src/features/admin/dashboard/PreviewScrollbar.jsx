import { useEffect, useRef, useState } from 'react';

// Lo que avanza la flecha de la barra nativa de Chromium y Firefox; la rueda en líneas usa el mismo paso.
const LINE_STEP = 40;
const ARROW = 'h-[7.5px] w-[8.66px] bg-muted';

const scrollRange = (root) => root.scrollHeight - root.clientHeight;
// Un modal de la tienda bloquea su desplazamiento con overflow hidden en <body> (Modal.jsx); como la nativa, la barra lo respeta.
const isScrollLocked = (root) => root.ownerDocument.defaultView.getComputedStyle(root.ownerDocument.body).overflow === 'hidden';
const scrollStoreTo = (root, top) => !isScrollLocked(root) && root.scrollTo({ top });
const scrollStoreBy = (root, delta) => scrollStoreTo(root, root.scrollTop + delta);

/** Posición (0 a 1), parte visible (0 a 1) y bloqueo del documento de la tienda; se recalcula al desplazarla, al crecer o al bloquearla. */
function useStoreScroll(storeDocument) {
  const [scroll, setScroll] = useState(null);
  useEffect(() => {
    if (!storeDocument) return undefined;
    const view = storeDocument.defaultView;
    const root = storeDocument.documentElement;
    const update = () => {
      const range = scrollRange(root);
      setScroll({
        position: range > 0 ? root.scrollTop / range : 0,
        visible: Math.min(root.clientHeight / root.scrollHeight, 1),
        locked: isScrollLocked(root),
      });
    };
    update();
    // La portada carga imágenes después del load y el documento crece sin desplazarse.
    const observer = new view.ResizeObserver(update);
    observer.observe(root);
    const lockObserver = new view.MutationObserver(update);
    lockObserver.observe(storeDocument.body, { attributes: true, attributeFilter: ['style', 'class'] });
    view.addEventListener('scroll', update);
    view.addEventListener('resize', update);
    return () => {
      // Al soltar un documento (p. ej. «Actualizar») su medida deja de valer hasta que cargue el siguiente.
      setScroll(null);
      observer.disconnect();
      lockObserver.disconnect();
      view.removeEventListener('scroll', update);
      view.removeEventListener('resize', update);
    };
  }, [storeDocument]);
  return scroll;
}

/**
 * Barra de desplazamiento que dibuja el wireframe 01 · Inicio junto a la tienda: flechas y pulgar de 10 px en
 * #777482 sobre el fondo del panel, sin carril. Reemplaza la nativa del iframe (oculta en `theme.css`) y mueve su documento, del mismo origen.
 */
export function PreviewScrollbar({ storeDocument, controls }) {
  const scroll = useStoreScroll(storeDocument);
  const trackRef = useRef(null);
  const thumbRef = useRef(null);
  const drag = useRef(null);
  const root = storeDocument?.documentElement;

  const scrollBy = (delta) => root && scrollStoreBy(root, delta);
  const endDrag = () => (drag.current = null);

  useEffect(() => {
    const scrollbar = trackRef.current.parentElement;
    // La rueda sobre la barra mueve la tienda y no el panel; React registra onWheel como pasivo.
    const onWheel = (event) => {
      if (!root) return;
      event.preventDefault();
      const delta = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * LINE_STEP : event.deltaY;
      scrollStoreBy(root, delta);
    };
    scrollbar.addEventListener('wheel', onWheel, { passive: false });
    return () => scrollbar.removeEventListener('wheel', onWheel);
  }, [root]);

  const onKeyDown = (event) => {
    if (!root) return;
    const page = root.clientHeight;
    const moves = { ArrowDown: LINE_STEP, ArrowUp: -LINE_STEP, PageDown: page, PageUp: -page };
    if (event.key in moves) scrollBy(moves[event.key]);
    else if (event.key === 'Home') scrollStoreTo(root, 0);
    else if (event.key === 'End') scrollStoreTo(root, scrollRange(root));
    else return;
    event.preventDefault();
  };

  const onTrackPointerDown = (event) => {
    if (!root || event.target !== trackRef.current) return;
    const thumb = thumbRef.current?.getBoundingClientRect();
    if (thumb) scrollBy(event.clientY < thumb.top ? -root.clientHeight : root.clientHeight);
  };

  const onThumbPointerDown = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { startY: event.clientY, startTop: root.scrollTop };
  };

  const onThumbPointerMove = (event) => {
    if (!drag.current) return;
    const travel = trackRef.current.getBoundingClientRect().height - thumbRef.current.getBoundingClientRect().height;
    scrollStoreTo(root, drag.current.startTop + ((event.clientY - drag.current.startY) / travel) * scrollRange(root));
  };

  const showThumb = scroll && !scroll.locked && scroll.visible < 1;
  return (
    <div
      role="scrollbar"
      aria-label="Desplazamiento de la vista en vivo"
      aria-controls={controls}
      aria-orientation="vertical"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round((scroll?.position ?? 0) * 100)}
      tabIndex={0}
      onKeyDown={onKeyDown}
      className="flex w-[18px] shrink-0 touch-none flex-col items-center bg-canvas focus-visible:outline-offset-[-3px]"
    >
      <div onPointerDown={() => scrollBy(-LINE_STEP)} className="flex h-[16px] w-full justify-center pt-[4px]">
        <span className={`${ARROW} [clip-path:polygon(50%_0,100%_100%,0_100%)]`} />
      </div>
      <div ref={trackRef} onPointerDown={onTrackPointerDown} className="relative w-[10px] flex-1">
        {showThumb && (
          <div
            ref={thumbRef}
            onPointerDown={onThumbPointerDown}
            onPointerMove={onThumbPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            className="absolute inset-x-0 bg-muted"
            style={{ height: `${scroll.visible * 100}%`, top: `${(1 - scroll.visible) * scroll.position * 100}%` }}
          />
        )}
      </div>
      <div onPointerDown={() => scrollBy(LINE_STEP)} className="flex h-[18px] w-full justify-center pt-[4.5px]">
        <span className={`${ARROW} [clip-path:polygon(0_0,100%_0,50%_100%)]`} />
      </div>
    </div>
  );
}
