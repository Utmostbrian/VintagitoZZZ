import { Link, useLocation, useNavigate } from 'react-router';
import { StockBadge } from '@/components/ui/Badge';
import { Icon } from '@/components/ui/Icon';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { EVENT_NAMES, track } from '@/lib/analytics';
import { formatPrice } from '@/lib/money';
import { productHref } from './productLink';
import { useAddToCart } from './useAddToCart';

// El SVG dibuja la foto de 261×285 (CATÁLOGO) o 257×285 (Colección) con un trazo de 2 px centrado: por fuera mide
// 263×287 o 259×287, que es la caja con borde. En Colección el wireframe corre 2 px a la izquierda la etiqueta, el
// texto y el carrito.
const CARD_VARIANTS = {
  catalog: {
    width: 263,
    image: 'aspect-[263/287]',
    badge: 'left-[3px]',
    body: 'pl-[14px]',
    cart: 'right-[9px]',
  },
  collection: {
    width: 259,
    image: 'aspect-[259/287]',
    badge: 'left-px',
    body: 'pl-[12px]',
    cart: 'right-[7px]',
  },
};
const PHOTO_HEIGHT = 287;
// Desde lg la tarjeta ocupa una de las cuatro columnas fluidas: poco menos de un cuarto de la ventana.
const IMAGE_SIZES = '(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw';

/**
 * Tarjeta de prenda de los wireframes CATÁLOGO y Colección: foto, estado, título, precio y carrito. El carrito agrega la
 * prenda y abre su ficha para que la persona vea lo que llevó; quien pasa `onAdd` (el carrito) avisa a su manera.
 */
export function ProductCard({ product, listName, position, variant = 'catalog', onAdd }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { inCart, addToCart } = useAddToCart(product);
  const available = product.estado_stock === 'disponible';
  const card = CARD_VARIANTS[variant];
  const href = productHref(location, product._id);
  const trackSelect = () => track(EVENT_NAMES.selectItem, { product_id: product._id, lista: listName, posicion: position });

  return (
    <article className="relative flex flex-col">
      <Link to={href} onClick={trackSelect} className={`block overflow-hidden border-2 border-ink ${card.image}`}>
        <ResponsiveImage
          source={product.imagenes[0]}
          alt={product.titulo}
          width={card.width}
          height={PHOTO_HEIGHT}
          sizes={IMAGE_SIZES}
          className="size-full object-cover"
        />
      </Link>
      <StockBadge
        status={product.estado_stock}
        className={`absolute top-[calc(100%-114px)] ${card.badge} flex h-[27px] w-[119px] items-center pt-0 pr-[6px] pb-[3px] pl-[7.5px] text-xl leading-none`}
      />
      <div className={`relative h-[111px] border-2 border-t-0 border-ink pt-[40px] pr-11 ${card.body}`}>
        <h3 className="truncate font-sans text-base leading-none">
          <Link to={href} onClick={trackSelect}>
            {product.titulo}
          </Link>
        </h3>
        <p className="mt-[11px] font-heading text-[1.85rem] leading-none">{formatPrice(product.precio)}</p>
        <button
          type="button"
          onClick={(event) => {
            onAdd?.(event.currentTarget);
            addToCart();
            if (!onAdd) navigate(href);
          }}
          disabled={!available || inCart}
          aria-label={inCart ? `${product.titulo} ya está en el carrito` : `Agregar ${product.titulo} al carrito`}
          className={`absolute ${card.cart} bottom-[9px] flex size-11 items-center justify-center disabled:opacity-40`}
        >
          <Icon name="cart-card" className="h-[25.13px] w-[28.96px]" />
        </button>
      </div>
    </article>
  );
}
