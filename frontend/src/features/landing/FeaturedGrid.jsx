import { useEffect, useId, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Icon } from '@/components/ui/Icon';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { Skeleton } from '@/components/ui/Skeleton';
import { productHref } from '@/features/catalog/productLink';
import { useAsync } from '@/hooks/useAsync';
import { EVENT_NAMES, track } from '@/lib/analytics';
import { listFeaturedProducts } from '@/services/productService';
import { carouselSlots } from './carouselSlots';
import { SectionError } from './SectionError';

const FEATURED_LIST = 'destacados';

// Medidas del wireframe Home: tarjeta de 265 px, vecinas a 312 px del centro y extremas a 600 px, giradas.
const SLOT_SHIFT_PERCENT = [0, 118, 226];
const EDGE_TILT_DEG = 35;

function slotTransform(offset) {
  const distance = Math.abs(offset);
  const direction = Math.sign(offset);
  const tilt = distance === 2 ? ` perspective(800px) rotateY(${-direction * EDGE_TILT_DEG}deg)` : '';
  return `translateX(${direction * SLOT_SHIFT_PERCENT[distance]}%)${tilt}`;
}

function CarouselButton({ direction, onClick }) {
  const label = direction === 'next' ? 'Ver favorito siguiente' : 'Ver favorito anterior';
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex size-11 items-center justify-center rounded-full bg-ink text-paper transition-colors hover:bg-strong"
    >
      <Icon name={direction === 'next' ? 'chevron-right' : 'chevron-left'} className="size-6" />
    </button>
  );
}

function FeaturedCarousel({ products }) {
  const location = useLocation();
  const [active, setActive] = useState(0);
  const step = (delta) => setActive((current) => (current + delta + products.length) % products.length);

  return (
    <>
      <div className="relative mx-auto mt-10 h-[262px] w-[200px] md:h-[342px] md:w-[265px]">
        {carouselSlots(products.length, active).map(({ index, offset }) => {
          const product = products[index];
          const isActive = offset === 0;
          return (
            <Link
              key={product._id}
              to={productHref(location, product._id)}
              aria-current={isActive || undefined}
              onClick={() => track(EVENT_NAMES.selectItem, { product_id: product._id, lista: FEATURED_LIST, posicion: index })}
              style={{ transform: slotTransform(offset), zIndex: 10 - Math.abs(offset) }}
              className={`absolute inset-0 overflow-hidden rounded-(--radius-card) transition-transform duration-500 motion-reduce:transition-none ${isActive ? 'shadow-float' : ''} ${Math.abs(offset) === 2 ? 'blur-[2px]' : ''}`}
            >
              <ResponsiveImage
                source={product.imagenes[0]}
                alt={product.titulo}
                width={265}
                height={342}
                sizes="265px"
                className="size-full object-cover"
              />
            </Link>
          );
        })}
      </div>
      {products.length > 1 && (
        <div className="mt-8 flex justify-center gap-4">
          <CarouselButton direction="previous" onClick={() => step(-1)} />
          <CarouselButton direction="next" onClick={() => step(1)} />
        </div>
      )}
    </>
  );
}

/** «Algunos de Nuestros Favoritos»: carrusel de GET /api/productos/destacados (RF-06, RF-12, RF-25). */
export function FeaturedGrid() {
  const titleId = useId();
  const featured = useAsync(listFeaturedProducts, []);

  useEffect(() => {
    if (featured.status === 'success') track(EVENT_NAMES.viewItemList, { lista: FEATURED_LIST });
  }, [featured.status]);

  return (
    <section aria-labelledby={titleId} className="overflow-x-clip py-16 text-center">
      <h2 id={titleId} className="flex flex-col font-display leading-none">
        <span className="text-2xl md:text-[2.75rem]">Algunos de Nuestros</span>
        <span className="text-4xl md:text-[4rem]">Favoritos</span>
      </h2>
      {featured.status === 'loading' && (
        <Skeleton className="mx-auto mt-10 h-[262px] w-[200px] rounded-(--radius-card) md:h-[342px] md:w-[265px]" />
      )}
      {featured.status === 'error' && (
        <SectionError message="No pudimos cargar los favoritos." onRetry={featured.reload} />
      )}
      {featured.status === 'success' &&
        (featured.data.length ? (
          <FeaturedCarousel products={featured.data} />
        ) : (
          <p className="mt-8 text-lg">Pronto vas a ver aquí nuestras prendas favoritas.</p>
        ))}
    </section>
  );
}
