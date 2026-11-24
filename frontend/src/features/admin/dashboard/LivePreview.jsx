import { useEffect, useRef, useState } from 'react';
import { PreviewHeader } from './PreviewHeader';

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
  const { boxRef, frameStyle } = useScaledFrame();
  return (
    <section aria-label="Vista en vivo" className="overflow-hidden rounded-card border-2 border-ink bg-paper">
      <PreviewHeader onRefresh={() => setVersion((value) => value + 1)} href={STORE_HOME} />
      <div ref={boxRef} className="h-[420px] overflow-hidden lg:h-[556px]">
        <iframe key={version} src={STORE_HOME} title="Vista en vivo de la tienda" style={frameStyle} className="block size-full" />
      </div>
    </section>
  );
}
