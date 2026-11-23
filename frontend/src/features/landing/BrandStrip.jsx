import { useState } from 'react';
import { imageUrl } from '@/utils/cloudinary';
import { PlaybackToggle } from './PlaybackToggle';

function BrandList({ brands, paused, hidden = false }) {
  return (
    <ul
      aria-label={hidden ? undefined : 'Marcas'}
      aria-hidden={hidden || undefined}
      style={paused ? { animationPlayState: 'paused' } : undefined}
      className="flex shrink-0 animate-marquee items-center motion-reduce:animate-none max-lg:[zoom:calc(56/76)]"
    >
      {brands.map((brand) => (
        <li key={brand.nombre} className="flex shrink-0 pr-[29px]">
          <img
            srcSet={`${imageUrl(brand.imagen)} 2x`}
            alt={hidden ? '' : brand.nombre}
            className="max-h-[65px] max-w-[122px] object-contain"
            loading="lazy"
          />
        </li>
      ))}
    </ul>
  );
}

/**
 * Franja de marcas bajo la portada con el ángulo, el grosor y el centro del trazo del SVG Home.
 * La lista se duplica para que el loop no tenga corte; se detiene bajo el puntero o con su botón de pausa.
 * Desde lg el relleno inicial deja el primer logo en x=32 del lienzo y los separa 29 px, el promedio del SVG.
 * Cada logo trae al doble la caja, el recorte y el giro del SVG (scripts/assets/brand-logos.py); un logo
 * subido sin esa geometría queda dentro de la caja común de la franja (122×65, la mayor del SVG).
 * Bajo lg la lista se reduce en la proporción del alto de la franja móvil (h-14 frente a 76 px).
 */
export function BrandStrip({ brands }) {
  const [paused, setPaused] = useState(false);
  return (
    <div className="relative z-10 -mx-4 -mt-10 flex h-14 -rotate-[2.684deg] items-center overflow-hidden border-y-4 border-ink bg-paper hover:*:[animation-play-state:paused] lg:absolute lg:top-[602px] lg:mx-0 lg:mt-0 lg:h-[76px] lg:wf-w-1568 lg:wf-x-690 lg:-translate-x-1/2 lg:-translate-y-1/2 pl-[29px] lg:pl-[127px]">
      <BrandList brands={brands} paused={paused} />
      <BrandList brands={brands} paused={paused} hidden />
      <PlaybackToggle
        playing={!paused}
        onToggle={() => setPaused((current) => !current)}
        target="marcas"
        className="absolute top-1/2 right-6 -translate-y-1/2 motion-reduce:hidden lg:right-[60px]"
      />
    </div>
  );
}
