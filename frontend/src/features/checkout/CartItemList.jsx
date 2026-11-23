import { useId } from 'react';
import { Icon } from '@/components/ui/Icon';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { formatPrice } from '@/lib/money';
import { ContinueShoppingLink } from './ContinueShoppingLink';
import { focusNeighbourButton } from './focusNeighbourButton';

const ITEM_IMAGE_SIZES = '(min-width: 1024px) 195px, 96px';

/** Tarjeta «Producto» del wireframe CARRITO: foto, título, precio y botón para quitar (RF-07). */
export function CartItemList({ items, onRemove }) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="rounded-cart border-2 border-ink px-5 py-6 sm:px-10 sm:py-8">
      <h2 id={headingId} className="font-heading text-[2.75rem] leading-none">
        Producto
      </h2>
      <hr className="mt-4 border-t-2 border-line" />
      <ul className="divide-y-2 divide-line">
        {items.map((item) => (
          <li key={item._id} className="flex items-center gap-4 py-6 sm:gap-8">
            <ResponsiveImage
              source={item.imagenes[0]}
              alt={item.titulo}
              width={195}
              height={193}
              sizes={ITEM_IMAGE_SIZES}
              className="size-24 shrink-0 border-2 border-ink object-cover lg:h-[193px] lg:w-[195px]"
            />
            <div className="min-w-0 flex-1">
              <p className="font-heading text-lg leading-snug">{item.titulo}</p>
              <p className="mt-2 font-heading text-[1.6rem] leading-none">{formatPrice(item.precio)}</p>
            </div>
            <button
              type="button"
              onClick={(event) => {
                focusNeighbourButton(event.currentTarget, 'li');
                onRemove(item._id);
              }}
              aria-label={`Quitar ${item.titulo} del carrito`}
              className="flex size-11 shrink-0 items-center justify-center"
            >
              <Icon name="trash" className="size-7" />
            </button>
          </li>
        ))}
      </ul>
      <ContinueShoppingLink className="mt-2" />
    </section>
  );
}
