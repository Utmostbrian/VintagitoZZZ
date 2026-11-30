import { Link, useLocation, useNavigate } from 'react-router';
import { StockBadge } from '@/components/ui/Badge';
import { Icon } from '@/components/ui/Icon';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { EVENT_NAMES, track } from '@/lib/analytics';
import { formatPrice } from '@/lib/money';
import { productHref } from './productLink';
import { useAddToCart } from './useAddToCart';

// Bajo lg, px del SVG móvil (lienzo de 892): tarjetas de 352 × 563 (CATÁLOGO) o 388 × 627 (Colección) con trazo de 3 px.
// Desde lg, el SVG de 1440 dibuja la foto de 261×285 o 257×285 con un trazo de 2 px centrado: por fuera mide 263×287 o
// 259×287. La etiqueta usa max-lg: porque StockBadge trae sus propios utilitarios de tamaño y relleno. El SVG móvil estira el
// carrito de escritorio un 7,3 % en alto (40,3 / 37,55 en Colección, 36,7 / 34,19 en CATÁLOGO); la máscara guarda la
// proporción del ícono, así que el estirado va como escala.
// El enlace del título se estira sobre el cuerpo para tener 44 px reales de área táctil; el carrito va después en el DOM y
// queda encima.
const CARD_VARIANTS = {
  catalog: {
    width: 263,
    image: 'aspect-[352/385] lg:aspect-[263/287]',
    badge:
      'max-lg:top-[calc(100%-181px)] max-lg:left-0 max-lg:h-[45px] max-lg:w-[198.33px] max-lg:pl-[12.5px] max-lg:text-[33px] lg:left-[3px]',
    body: 'h-[178px] pt-[50px] pr-[19px] pl-[18px] lg:pl-[14px]',
    title: 'text-[22px] leading-[29px]',
    price: 'mt-[6px] text-[41px]',
    cart: 'right-[7px] bottom-[7.5px] lg:right-[9px]',
    cartIcon: 'w-[39.4px]',
  },
  collection: {
    width: 259,
    image: 'aspect-[388/430] lg:aspect-[259/287]',
    badge:
      'max-lg:top-[calc(100%-200px)] max-lg:left-0 max-lg:h-[49px] max-lg:w-[218px] max-lg:pl-[13.5px] max-lg:text-[36.5px] lg:left-px',
    body: 'h-[197px] pt-[56px] pr-[21px] pl-[20px] lg:pl-[12px]',
    title: 'text-[25px] leading-[31px]',
    price: 'mt-[8px] text-[44px]',
    cart: 'right-[12.5px] bottom-[12.5px] lg:right-[7px]',
    cartIcon: 'w-[43.27px]',
  },
};
const PHOTO_HEIGHT = 287;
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
  const trackSelect = () => track(EVENT_NAMES.selectItem, { product_id: product._id, lista: listName, posicion: position });

  return (
    <article className="relative flex flex-col">
      <Link to={href} onClick={trackSelect} className={`block overflow-hidden border-3 border-ink lg:border-2 ${card.image}`}>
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
        className={`absolute top-[calc(100%-114px)] flex h-[27px] w-[119px] items-center pt-0 pr-[6px] pb-[3px] pl-[7.5px] text-xl leading-none max-lg:pt-px max-lg:pb-0 ${card.badge}`}
      />
      <div className={`relative border-3 border-t-0 border-ink lg:h-[111px] lg:border-2 lg:border-t-0 lg:pt-[40px] lg:pr-11 ${card.body}`}>
        <h3 className={`font-sans max-lg:line-clamp-2 max-lg:h-[2lh] lg:truncate lg:text-base lg:leading-none ${card.title}`}>
          <Link to={href} onClick={trackSelect} className="after:absolute after:inset-0">
            {product.titulo}
          </Link>
        </h3>
        <p className={`font-heading leading-none lg:mt-[11px] lg:text-[1.85rem] ${card.price}`}>{formatPrice(product.precio)}</p>
        <button
          type="button"
          onClick={(event) => {
            onAdd?.(event.currentTarget);
            addToCart();
            if (!onAdd) navigate(href);
          }}
          disabled={!available || inCart}
          aria-label={inCart ? `${product.titulo} ya está en el carrito` : `Agregar ${product.titulo} al carrito`}
          className={`absolute flex size-16 items-center justify-center disabled:opacity-40 lg:bottom-[9px] lg:size-11 ${card.cart}`}
        >
          <span className="tap-area flex">
            <Icon name="cart-card" className={`aspect-[28.96/25.13] max-lg:scale-y-[1.073] lg:w-[28.96px] ${card.cartIcon}`} />
          </span>
        </button>
      </div>
    </article>
  );
}
