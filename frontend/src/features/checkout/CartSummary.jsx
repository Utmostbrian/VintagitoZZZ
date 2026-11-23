import { useId } from 'react';
import { formatPrice } from '@/lib/money';
import { ReceiptTicket } from './ReceiptTicket';

/** Ticket «Resumen del pedido» (wireframe CARRITO). En el paso de datos lista las prendas que se envían. */
export function CartSummary({ items, total, showItems = false, className = '', children }) {
  const headingId = useId();
  return (
    <ReceiptTicket labelledBy={headingId} className={className}>
      <h2 id={headingId} className="mt-12 font-heading text-[2rem] leading-none lg:mt-[61.4px] lg:pl-3 lg:text-[2.25rem]">
        Resumen del pedido
      </h2>
      <hr className="mt-4 border-t-[3px] border-line lg:mt-[16.71px]" />
      {showItems && (
        <ul className="mt-4 space-y-2 lg:px-3">
          {items.map((item) => (
            <li key={item._id} className="flex justify-between gap-4">
              <span>{item.titulo}</span>
              <span className="shrink-0 font-heading">{formatPrice(item.precio)}</span>
            </li>
          ))}
        </ul>
      )}
      <dl className="mt-4 flex items-center justify-between font-heading leading-none lg:mt-[16.49px] lg:pr-12 lg:pl-3">
        <dt className="text-2xl leading-none">Subtotal</dt>
        <dd className="text-[1.875rem]">{formatPrice(total)}</dd>
      </dl>
      <hr className="mt-5 border-t-[3px] border-line lg:mt-[23.51px] lg:mr-[-2px] lg:ml-[2px]" />
      {children}
    </ReceiptTicket>
  );
}
