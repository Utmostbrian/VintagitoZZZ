import { Link, useLocation, useNavigate } from 'react-router';
import { StockBadge } from '@/components/ui/Badge';
import { Icon } from '@/components/ui/Icon';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { EVENT_NAMES, track } from '@/lib/analytics';
import { formatPrice } from '@/lib/money';
import { productHref } from './productLink';
import { useAddToCart } from './useAddToCart';

// Desde lg, y fuera del lienzo móvil (las recomendadas del carrito), el SVG de 1440 dibuja la foto de 261×285 o 257×285
// con un trazo de 2 px centrado: por fuera mide 263×287 o 259×287. Bajo lg y dentro de .mobile-canvas valen los px del
// SVG móvil (lienzo de 892): tarjetas de 352 × 563 (CATÁLOGO) o 388 × 627 (Colección) con trazo de 3 px; fuera del
// lienzo esos px no se escalan y la tarjeta desborda la pantalla. El SVG móvil estira el carrito de escritorio un 7,3 %
// en alto (40,3 / 37,55 en Colección, 36,7 / 34,19 en CATÁLOGO); la máscara guarda la proporción del ícono, así que el
// estirado va como escala.
// La etiqueta de estado arranca en el borde exterior del trazo en las dos variantes, sin hueco blanco a la izquierda (pedido
// del 01/12/2026, tomando Colección como base), y mide lo que su texto más el mismo relleno a cada lado.
// El enlace del título se estira sobre el cuerpo para tener 44 px reales de área táctil; el carrito va después en el DOM y
// queda encima.
const CARD_VARIANTS = {
  catalog: {
    width: 263,
    image: 'aspect-[263/287] max-lg:in-[.mobile-canvas]:aspect-[352/385]',
    badge:
      'left-0 max-lg:in-[.mobile-canvas]:top-[calc(100%-181px)] max-lg:in-[.mobile-canvas]:left-0 max-lg:in-[.mobile-canvas]:h-[45px] max-lg:in-[.mobile-canvas]:pr-[12.5px] max-lg:in-[.mobile-canvas]:pl-[12.5px] max-lg:in-[.mobile-canvas]:text-[33px]',
    body: 'pl-[14px] max-lg:in-[.mobile-canvas]:h-[178px] max-lg:in-[.mobile-canvas]:pt-[50px] max-lg:in-[.mobile-canvas]:pr-[19px] max-lg:in-[.mobile-canvas]:pl-[18px]',
    title: 'max-lg:in-[.mobile-canvas]:text-[22px] max-lg:in-[.mobile-canvas]:leading-[29px]',
    price: 'max-lg:in-[.mobile-canvas]:mt-[6px] max-lg:in-[.mobile-canvas]:text-[41px]',
    cart: 'right-[9px] max-lg:in-[.mobile-canvas]:right-[7px] max-lg:in-[.mobile-canvas]:bottom-[7.5px]',
    cartIcon: 'max-lg:in-[.mobile-canvas]:w-[39.4px]',
  },
  collection: {
    width: 259,
    image: 'aspect-[259/287] max-lg:in-[.mobile-canvas]:aspect-[388/430]',
    badge:
      'left-0 max-lg:in-[.mobile-canvas]:top-[calc(100%-200px)] max-lg:in-[.mobile-canvas]:left-0 max-lg:in-[.mobile-canvas]:h-[49px] max-lg:in-[.mobile-canvas]:pr-[13.5px] max-lg:in-[.mobile-canvas]:pl-[13.5px] max-lg:in-[.mobile-canvas]:text-[36.5px]',
    body: 'pl-[12px] max-lg:in-[.mobile-canvas]:h-[197px] max-lg:in-[.mobile-canvas]:pt-[56px] max-lg:in-[.mobile-canvas]:pr-[21px] max-lg:in-[.mobile-canvas]:pl-[20px]',
    title: 'max-lg:in-[.mobile-canvas]:text-[25px] max-lg:in-[.mobile-canvas]:leading-[31px]',
    price: 'max-lg:in-[.mobile-canvas]:mt-[8px] max-lg:in-[.mobile-canvas]:text-[44px]',
    cart: 'right-[7px] max-lg:in-[.mobile-canvas]:right-[12.5px] max-lg:in-[.mobile-canvas]:bottom-[12.5px]',
    cartIcon: 'max-lg:in-[.mobile-canvas]:w-[43.27px]',
  },
};
const PHOTO_HEIGHT = 287;
// Desde lg la página se dibuja a --design-scale: el trazo de 2 px y el título de 16 px del wireframe se veían más delgados
// y chicos (pedido del 15/12/2026), así que desde lg miden esos px reales en pantalla.
const STROKE_CLASS = 'lg:border-[length:calc(2px/var(--design-scale))]';
const TITLE_SIZE_CLASS = 'lg:text-[length:calc(16px/var(--design-scale))]';
// Dos columnas bajo lg; desde lg la tarjeta ocupa una de las cuatro columnas fluidas: poco menos de un cuarto de la ventana.
const IMAGE_SIZES = '(min-width: 1024px) 25vw, 50vw';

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
  const trackSelect = () => track(EVENT_NAMES.selectItem, { product, listName, position });

  return (
    <article className="relative flex flex-col">
      <Link to={href} onClick={trackSelect} className={`block overflow-hidden border-2 border-ink max-lg:in-[.mobile-canvas]:border-3 ${STROKE_CLASS} ${card.image}`}>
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
        className={`absolute top-[calc(100%-114px)] flex h-[27px] items-center pt-0 pr-[7.5px] pb-[3px] pl-[7.5px] text-xl leading-none max-lg:in-[.mobile-canvas]:pt-px max-lg:in-[.mobile-canvas]:pb-0 ${card.badge}`}
      />
      <div className={`relative h-[111px] border-2 border-t-0 border-ink pt-[40px] pr-11 max-lg:in-[.mobile-canvas]:border-3 max-lg:in-[.mobile-canvas]:border-t-0 ${STROKE_CLASS} lg:border-t-0 ${card.body}`}>
        <h3 className={`truncate font-sans text-base leading-none font-normal ${TITLE_SIZE_CLASS} max-lg:in-[.mobile-canvas]:line-clamp-2 max-lg:in-[.mobile-canvas]:h-[2lh] max-lg:in-[.mobile-canvas]:whitespace-normal ${card.title}`}>
          <Link to={href} onClick={trackSelect} className="after:absolute after:inset-0">
            {product.titulo}
          </Link>
        </h3>
        <p className={`mt-[11px] font-heading text-[1.85rem] leading-none ${card.price}`}>{formatPrice(product.precio)}</p>
        <button
          type="button"
          onClick={(event) => {
            onAdd?.(event.currentTarget);
            addToCart();
            if (!onAdd) navigate(href);
          }}
          disabled={!available || inCart}
          aria-label={inCart ? `${product.titulo} ya está en el carrito` : `Agregar ${product.titulo} al carrito`}
          className={`absolute bottom-[9px] flex size-11 items-center justify-center disabled:opacity-40 max-lg:in-[.mobile-canvas]:size-16 ${card.cart}`}
        >
          <span className="tap-area flex">
            <Icon name="cart-card" className={`aspect-[28.96/25.13] w-[28.96px] lg:h-[25.13px] max-lg:in-[.mobile-canvas]:scale-y-[1.073] ${card.cartIcon}`} />
          </span>
        </button>
      </div>
    </article>
  );
}
