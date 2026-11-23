function BrandList({ brands, hidden = false }) {
  return (
    <ul
      aria-label={hidden ? undefined : 'Marcas'}
      aria-hidden={hidden || undefined}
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

/** Franja inclinada de marcas bajo la portada (wireframe Home); la lista se duplica para que el loop no tenga corte y se detiene bajo el puntero. */
export function BrandStrip({ brands }) {
  return (
    <div className="relative z-10 -mx-4 -mt-10 flex -rotate-3 overflow-hidden border-y-4 border-ink bg-paper py-4 md:-mt-16 md:py-5 hover:*:[animation-play-state:paused]">
      <BrandList brands={brands} />
      <BrandList brands={brands} hidden />
    </div>
  );
}
