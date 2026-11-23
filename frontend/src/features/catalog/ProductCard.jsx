import { Link, useLocation } from 'react-router';
import { StockBadge } from '@/components/ui/Badge';
import { Icon } from '@/components/ui/Icon';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { EVENT_NAMES, track } from '@/lib/analytics';
import { formatPrice } from '@/lib/money';
import { productHref } from './productLink';
import { useAddToCart } from './useAddToCart';

// CATÁLOGO usa tarjetas de 261 px y Colección de 257 px; la foto mide 285 px de alto en ambas.
const CARD_VARIANTS = {
  catalog: { width: 261, sizes: '(min-width: 1024px) 261px, (min-width: 640px) 33vw, 50vw', image: 'aspect-[261/285]' },
  collection: { width: 257, sizes: '(min-width: 1024px) 257px, (min-width: 640px) 33vw, 50vw', image: 'aspect-[257/285]' },
};
const PHOTO_HEIGHT = 285;

/** Tarjeta de prenda de los wireframes CATÁLOGO y Colección: foto, estado, título, precio y carrito. */
export function ProductCard({ product, listName, position, variant = 'catalog', onAdd }) {
  const location = useLocation();
  const { inCart, addToCart } = useAddToCart(product);
  const available = product.estado_stock === 'disponible';
  const card = CARD_VARIANTS[variant];
  const href = productHref(location, product._id);
  const trackSelect = () => track(EVENT_NAMES.selectItem, { product_id: product._id, lista: listName, posicion: position });

  return (
    <article className="relative flex flex-col">
      <Link to={href} onClick={trackSelect} className={`block border-2 border-ink ${card.image}`}>
        <ResponsiveImage
          source={product.imagenes[0]}
          alt={product.titulo}
          width={card.width}
          height={PHOTO_HEIGHT}
          sizes={card.sizes}
          className="size-full object-cover"
        />
      </Link>
      <StockBadge
        status={product.estado_stock}
        className="absolute top-[calc(100%-112px)] left-px flex h-[27px] w-[119px] items-center px-[6px] py-0 text-xl leading-none"
      />
      <div className="relative h-[111px] border-2 border-t-0 border-ink pt-[38px] pr-11 pl-[15px]">
        <h3 className="truncate font-sans text-base leading-none">
          <Link to={href} onClick={trackSelect}>
            {product.titulo}
          </Link>
        </h3>
        <p className="mt-[15px] font-heading text-[1.85rem] leading-none">{formatPrice(product.precio)}</p>
        <button
          type="button"
          onClick={(event) => {
            onAdd?.(event.currentTarget);
            addToCart();
          }}
          disabled={!available || inCart}
          aria-label={inCart ? `${product.titulo} ya está en el carrito` : `Agregar ${product.titulo} al carrito`}
          className="absolute right-[3px] bottom-[11px] flex size-11 items-center justify-center disabled:opacity-40"
        >
          <Icon name="cart-card" className="h-[25.13px] w-[28.96px]" />
        </button>
      </div>
    </article>
  );
}
