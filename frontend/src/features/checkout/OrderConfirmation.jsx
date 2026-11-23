import { useEffect, useId, useRef } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { env } from '@/lib/env';
import { formatPrice } from '@/lib/money';
import { ReceiptTicket } from './ReceiptTicket';

const timeFormatter = new Intl.DateTimeFormat(env.locale, { timeStyle: 'short' });

/** Confirmación (P-06): código, total y plazo de la reserva; el enlace de WhatsApp viene de la API (TRD 4.3). */
export function OrderConfirmation({ order, whatsappUrl }) {
  const headingId = useId();
  const headingRef = useRef(null);
  useEffect(() => headingRef.current?.focus(), []);

  return (
    <ReceiptTicket labelledBy={headingId} className="mx-auto max-w-[536px]">
      <p className="text-center font-display text-3xl uppercase">Vintagitozzz</p>
      <h1 id={headingId} ref={headingRef} tabIndex={-1} className="mt-4 text-center font-heading text-[2.2rem] leading-tight">
        Pedido registrado
      </h1>
      <hr className="my-6 border-t-2 border-line" />
      <dl className="space-y-3 font-heading text-xl">
        <div className="flex justify-between gap-4">
          <dt>Código del pedido</dt>
          <dd>{order.codigo_orden}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt>Total</dt>
          <dd>{formatPrice(order.total)}</dd>
        </div>
      </dl>
      <ul className="mt-4 space-y-1">
        {order.items.map((item) => (
          <li key={item.product_id}>{item.titulo}</li>
        ))}
      </ul>
      <hr className="my-6 border-t-2 border-line" />
      <p>
        Tus prendas quedan reservadas hasta las {timeFormatter.format(new Date(order.reserva_expira))}; termina de coordinar
        el pago y la entrega por WhatsApp.
      </p>
      <div className="mt-8 flex flex-col gap-3">
        <Button as="a" href={whatsappUrl} target="_blank" rel="noopener noreferrer" size="lg">
          <Icon name="message-circle" className="size-6" />
          Abrir WhatsApp
        </Button>
        <Link to="/catalogo" className="inline-flex min-h-11 items-center justify-center gap-2 font-heading text-lg">
          <Icon name="arrow-left" className="size-6" />
          Seguir comprando
        </Link>
      </div>
    </ReceiptTicket>
  );
}
