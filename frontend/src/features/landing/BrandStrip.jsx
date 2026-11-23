import { useState } from 'react';
import { PlaybackToggle } from './PlaybackToggle';

function BrandList({ brands, paused, hidden = false }) {
  return (
    <ul
      aria-label={hidden ? undefined : 'Marcas'}
      aria-hidden={hidden || undefined}
      style={paused ? { animationPlayState: 'paused' } : undefined}
      className="flex shrink-0 animate-marquee items-center motion-reduce:animate-none gap-12 pr-12 md:gap-16 md:pr-16"
    >
      {brands.map((brand) => (
        <li key={brand.nombre} className="shrink-0">
          <img src={brand.imagen} alt={hidden ? '' : brand.nombre} height="48" className="h-9 w-auto md:h-12" loading="lazy" />
        </li>
      ))}
    </ul>
  );
}

/** Franja inclinada de marcas bajo la portada (wireframe Home); la lista se duplica para que el loop no tenga corte y se detiene bajo el puntero o con su botón de pausa. */
export function BrandStrip({ brands }) {
  const [paused, setPaused] = useState(false);
  return (
    <div className="relative z-10 -mx-4 -mt-10 flex -rotate-3 overflow-hidden border-y-4 border-ink bg-paper py-4 md:-mt-16 md:py-5 hover:*:[animation-play-state:paused]">
      <BrandList brands={brands} paused={paused} />
      <BrandList brands={brands} paused={paused} hidden />
      <PlaybackToggle
        playing={!paused}
        onToggle={() => setPaused((current) => !current)}
        target="marcas"
        className="absolute top-1/2 right-6 -translate-y-1/2 motion-reduce:hidden md:right-10"
      />
    </div>
  );
}
