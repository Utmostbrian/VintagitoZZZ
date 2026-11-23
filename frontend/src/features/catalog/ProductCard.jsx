import { Link, useLocation } from 'react-router';
import { StockBadge } from '@/components/ui/Badge';
import { Icon } from '@/components/ui/Icon';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { useCart } from '@/hooks/useCart';
import { EVENT_NAMES, track } from '@/lib/analytics';
import { formatPrice } from '@/lib/money';
import { productHref } from './productLink';

const CARD_IMAGE_SIZES = '(min-width: 1024px) 261px, (min-width: 640px) 33vw, 50vw';

/** Tarjeta de prenda del catálogo (wireframe CATÁLOGO: foto 261×285, estado, título, precio y carrito). */
export function ProductCard({ product, listName, position }) {
  const location = useLocation();
  const { add, has } = useCart();
  const available = product.estado_stock === 'disponible';
  const inCart = has(product._id);

  const addToCart = () => {
    add(product._id);
    track(EVENT_NAMES.addToCart, { product_id: product._id, precio: product.precio });
  };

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
            onClick={addToCart}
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
