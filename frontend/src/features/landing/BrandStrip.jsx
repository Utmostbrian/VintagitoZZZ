import { useState } from 'react';
import { PlaybackToggle } from './PlaybackToggle';

function BrandList({ brands, paused, hidden = false }) {
  return (
    <ul
      aria-label={hidden ? undefined : 'Marcas'}
      aria-hidden={hidden || undefined}
      style={paused ? { animationPlayState: 'paused' } : undefined}
      className="flex shrink-0 animate-marquee items-center motion-reduce:animate-none"
    >
      {brands.map((brand) => (
        <li key={brand.nombre} className="flex w-20 shrink-0 justify-center lg:w-[109px]">
          <img
            src={brand.imagen}
            alt={hidden ? '' : brand.nombre}
            height="65"
            className="max-h-9 w-auto max-w-16 object-contain lg:max-h-[65px] lg:max-w-[97px]"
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
 * Desde lg el relleno inicial deja el primer logo en x=64 del lienzo, como en el wireframe.
 */
export function BrandStrip({ brands }) {
  const [paused, setPaused] = useState(false);
  return (
    <div className="relative z-10 -mx-4 -mt-10 flex h-14 -rotate-[2.684deg] items-center overflow-hidden border-y-4 border-ink bg-paper hover:*:[animation-play-state:paused] lg:absolute lg:top-[602px] lg:mx-0 lg:mt-0 lg:h-[76px] lg:wf-w-1568 lg:wf-x-690 lg:-translate-x-1/2 lg:-translate-y-1/2 lg:pl-[101px]">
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
