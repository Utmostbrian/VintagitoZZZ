import { useEffect, useId, useRef, useState } from 'react';
import { PreviewHeader } from './PreviewHeader';
import { PreviewScrollbar } from './PreviewScrollbar';

const STORE_HOME = '/';
// El wireframe muestra la tienda de escritorio (1440 px) reducida al recuadro; en pantallas angostas se ve a su ancho natural.
const STORE_DESKTOP_WIDTH = 1440;
const MIN_SCALED_WIDTH = 768;

function useScaledFrame() {
  const boxRef = useRef(null);
  const [box, setBox] = useState(null);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setBox(entry.contentRect));
    observer.observe(boxRef.current);
    return () => observer.disconnect();
  }, []);
  if (!box || box.width < MIN_SCALED_WIDTH) return { boxRef, frameStyle: undefined };
  const scale = box.width / STORE_DESKTOP_WIDTH;
  return {
    boxRef,
    frameStyle: { width: STORE_DESKTOP_WIDTH, height: box.height / scale, transform: `scale(${scale})`, transformOrigin: '0 0' },
  };
}

/** «Vista en vivo»: la tienda pública dentro del panel; «Actualizar» vuelve a montar el iframe. */
export function LivePreview() {
  const [version, setVersion] = useState(0);
  const [storeDocument, setStoreDocument] = useState(null);
  const frameId = useId();
  const { boxRef, frameStyle } = useScaledFrame();
  const refresh = () => {
    // El documento del iframe desmontado queda sin ventana (defaultView null): la barra lo suelta hasta el load del nuevo.
    setStoreDocument(null);
    setVersion((value) => value + 1);
  };
  return (
    <section aria-label="Vista en vivo" className="overflow-hidden rounded-card border-2 border-ink bg-paper">
      <PreviewHeader onRefresh={refresh} href={STORE_HOME} />
      <div className="flex h-[420px] lg:h-[556px]">
        <div ref={boxRef} className="min-w-0 flex-1 overflow-hidden">
          <iframe
            key={version}
            id={frameId}
            src={STORE_HOME}
            title="Vista en vivo de la tienda"
            style={frameStyle}
            onLoad={(event) => setStoreDocument(event.currentTarget.contentDocument)}
            className="block size-full"
          />
        </div>
        <PreviewScrollbar storeDocument={storeDocument} controls={frameId} />
      </div>
    </section>
  );
}
