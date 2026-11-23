import { useId } from 'react';
import { formatPrice } from '@/lib/money';
import { ReceiptTicket } from './ReceiptTicket';

/** Ticket «Resumen del pedido» (wireframe CARRITO). En el paso de datos lista las prendas que se envían. */
export function CartSummary({ items, total, showItems = false, children }) {
  const headingId = useId();
  return (
    <ReceiptTicket labelledBy={headingId}>
      <p className="text-center font-display text-3xl uppercase">Vintagitozzz</p>
      <h2 id={headingId} className="mt-4 text-center font-heading text-[2.2rem] leading-tight">
        Resumen del pedido
      </h2>
      <hr className="my-6 border-t-2 border-line" />
      {showItems && (
        <ul className="mb-6 space-y-2">
          {items.map((item) => (
            <li key={item._id} className="flex justify-between gap-4">
              <span>{item.titulo}</span>
              <span className="shrink-0 font-heading">{formatPrice(item.precio)}</span>
            </li>
          ))}
        </ul>
      )}
      <dl className="flex items-baseline justify-between font-heading text-2xl">
        <dt>Subtotal</dt>
        <dd>{formatPrice(total)}</dd>
      </dl>
      <hr className="my-6 border-t-2 border-line" />
      {children}
    </ReceiptTicket>
  );
}
