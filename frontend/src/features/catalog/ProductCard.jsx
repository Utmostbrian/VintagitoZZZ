import { Link, useLocation } from 'react-router';
import { StockBadge } from '@/components/ui/Badge';
import { Icon } from '@/components/ui/Icon';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { EVENT_NAMES, track } from '@/lib/analytics';
import { formatPrice } from '@/lib/money';
import { productHref } from './productLink';
import { useAddToCart } from './useAddToCart';

const CARD_IMAGE_SIZES = '(min-width: 1024px) 261px, (min-width: 640px) 33vw, 50vw';

/** Tarjeta de prenda del catálogo (wireframe CATÁLOGO: foto 261×285, estado, título, precio y carrito). */
export function ProductCard({ product, listName, position, onAdd }) {
  const location = useLocation();
  const { inCart, addToCart } = useAddToCart(product);
  const available = product.estado_stock === 'disponible';

  return (
    <article className="flex flex-col">
      <Link
        to={productHref(location, product._id)}
        onClick={() => track(EVENT_NAMES.selectItem, { product_id: product._id, lista: listName, posicion: position })}
        className="relative block aspect-[261/285] border-2 border-ink"
      >
        <ResponsiveImage
          source={product.imagenes[0]}
          alt={product.titulo}
          width={261}
          height={285}
          sizes={CARD_IMAGE_SIZES}
          className="size-full object-cover"
        />
        <StockBadge status={product.estado_stock} className="absolute bottom-0 left-0 min-w-[45%]" />
      </Link>
      <div className="flex min-h-[111px] flex-1 flex-col justify-between border-2 border-t-0 border-ink px-3 pt-3 pb-2">
        <h3 className="text-[0.95rem] leading-snug">
          <Link to={productHref(location, product._id)}>{product.titulo}</Link>
        </h3>
        <div className="flex items-center justify-between">
          <p className="font-heading text-[1.8rem] leading-none">{formatPrice(product.precio)}</p>
          <button
            type="button"
            onClick={(event) => {
              onAdd?.(event.currentTarget);
              addToCart();
            }}
            disabled={!available || inCart}
            aria-label={inCart ? `${product.titulo} ya está en el carrito` : `Agregar ${product.titulo} al carrito`}
            className="flex size-11 items-center justify-center disabled:opacity-40"
          >
            <Icon name={inCart ? 'check' : 'shopping-cart'} className="size-7" />
          </button>
        </div>
      </div>
    </article>
  );
}
