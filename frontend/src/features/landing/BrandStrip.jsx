import { useLayoutEffect, useRef, useState } from 'react';
import { useMouseHover } from '@/hooks/useMouseHover';
import { imageUrl } from '@/utils/cloudinary';

const MIN_COPIES = 3;

function BrandList({ brands, hidden = false, listRef }) {
  return (
    <ul
      ref={listRef}
      aria-label={hidden ? undefined : 'Marcas'}
      aria-hidden={hidden || undefined}
      className="flex shrink-0 animate-marquee items-center motion-reduce:animate-none"
    >
      {brands.map((brand) => (
        <li key={brand.nombre} className="flex shrink-0 pr-[29px]">
          <img
            srcSet={`${imageUrl(brand.imagen)} 2x`}
            alt={hidden ? '' : brand.nombre}
            className="max-h-[65px] max-w-[122px] object-contain"
          />
        </li>
      ))}
    </ul>
  );
}

// Las copias cubren el ancho de la franja mientras el ciclo avanza una copia; con dos, el lienzo escalado
// de pantallas anchas es más ancho que la lista y quedaba un tramo en blanco antes de volver a empezar.
function useCopiesToFill() {
  const stripRef = useRef(null);
  const listRef = useRef(null);
  const [copies, setCopies] = useState(MIN_COPIES);

  useLayoutEffect(() => {
    const strip = stripRef.current;
    const list = listRef.current;
    if (!strip || !list) return undefined;
    const update = () => {
      const listWidth = list.getBoundingClientRect().width;
      if (listWidth > 0) setCopies(Math.max(MIN_COPIES, Math.ceil(strip.getBoundingClientRect().width / listWidth) + 2));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(strip);
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  return { stripRef, listRef, copies };
}

/**
 * Franja de marcas bajo la portada con el ángulo, el grosor y el centro del trazo del SVG Home.
 * La lista se repite y cada copia arranca una posición a la izquierda (keyframes marquee), así el relleno
 * inicial nunca queda vacío y el loop no tiene corte; se detiene bajo el cursor (no con un toque) y queda quieta con prefers-reduced-motion.
 * Desde lg el relleno inicial deja el primer logo en x=32 del lienzo y los separa 29 px, el promedio del SVG.
 * Cada logo trae al doble la caja, el recorte y el giro del SVG (scripts/assets/brand-logos.py); un logo
 * subido sin esa geometría queda dentro de la caja común de la franja (122×65, la mayor del SVG).
 * Bajo lg la franja del lienzo de 892 px de «01 · Home — MÓVIL» tiene el mismo grosor y ángulo, con su propio largo y centro.
 */
export function BrandStrip({ brands }) {
  const { stripRef, listRef, copies } = useCopiesToFill();
  const [hovered, hoverHandlers] = useMouseHover();
  return (
    <div
      ref={stripRef}
      {...hoverHandlers}
      className={`absolute z-10 flex h-[76px] -translate-x-1/2 -translate-y-1/2 -rotate-[2.684deg] items-center overflow-hidden border-y-4 border-ink bg-paper ${hovered ? '*:[animation-play-state:paused]' : ''} max-lg:top-[478.7px] max-lg:left-[390.2px] max-lg:w-[1564.5px] max-lg:pl-[415px] lg:top-[602px] lg:wf-w-1568 lg:wf-x-690 lg:pl-[127px]`}
    >
      <BrandList brands={brands} listRef={listRef} />
      {Array.from({ length: copies - 1 }, (_, index) => (
        <BrandList key={index} brands={brands} hidden />
      ))}
    </div>
  );
}
