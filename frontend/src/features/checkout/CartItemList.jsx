import { useId } from 'react';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { formatPrice } from '@/lib/money';
import { CART_PANEL_CLASS, CART_PANEL_HEADING_CLASS, CART_PANEL_RULE_CLASS } from './cartPanelStyles';
import { ContinueShoppingLink } from './ContinueShoppingLink';
import { focusNeighbourButton } from './focusNeighbourButton';

const ITEM_IMAGE_SIZES = '(min-width: 1024px) 195px, 96px';

function CartItem({ item, onRemove }) {
  return (
    <li className="flex items-start gap-4 py-6 lg:gap-0 lg:pt-[38.5px] lg:pb-[47.5px]">
      <ResponsiveImage
        source={item.imagenes[0]}
        alt={item.titulo}
        width={195}
        height={193}
        sizes={ITEM_IMAGE_SIZES}
        className="size-24 shrink-0 border-2 border-ink object-cover lg:-ml-[2px] lg:h-[193px] lg:w-[195px]"
      />
      <div className="min-w-0 flex-1 pt-6 font-heading leading-none lg:ml-[21px] lg:pt-[59.66px]">
        <p className="text-lg leading-none lg:text-xl">{item.titulo}</p>
        <p className="mt-3 text-2xl leading-none lg:mt-[13.33px] lg:pl-2 lg:text-[1.875rem]">{formatPrice(item.precio)}</p>
      </div>
      <button
        type="button"
        onClick={(event) => {
          focusNeighbourButton(event.currentTarget, 'li');
          onRemove(item._id);
        }}
        aria-label={`Quitar ${item.titulo} del carrito`}
        className="mt-6 flex size-11 shrink-0 items-center justify-center lg:mt-[62.5px] lg:mr-[27.5px]"
      >
        <img src="/assets/icons/basura.webp" alt="" width={29} height={35} className="h-[35px] w-[29px]" />
      </button>
    </li>
  );
}

/** Tarjeta «Producto» del wireframe CARRITO: foto, título, precio y botón para quitar (RF-07). Sin prendas, una línea lo dice. */
export function CartItemList({ items, onRemove, className }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className={`${CART_PANEL_CLASS} ${className}`}>
      <h2 id={headingId} className={CART_PANEL_HEADING_CLASS}>
        Producto
      </h2>
      <hr className={CART_PANEL_RULE_CLASS} />
      {items.length ? (
        <ul className="divide-y-[3px] divide-line lg:ml-[2px]">
          {items.map((item) => (
            <CartItem key={item._id} item={item} onRemove={onRemove} />
          ))}
        </ul>
      ) : (
        <p className="py-6 font-heading text-xl leading-none lg:pt-[38.5px] lg:pb-[47.5px]">Tu carrito está vacío</p>
      )}
      <ContinueShoppingLink className="lg:mt-[8.88px]" />
    </section>
  );
}
