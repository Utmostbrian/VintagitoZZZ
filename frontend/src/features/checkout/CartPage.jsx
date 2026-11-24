import { useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useCart } from '@/hooks/useCart';
import { CartItemList } from './CartItemList';
import { CartSummary } from './CartSummary';
import { CheckoutForm } from './CheckoutForm';
import { OrderConfirmation } from './OrderConfirmation';
import { RecommendedProducts } from './RecommendedProducts';
import { useCartItems } from './useCartItems';
import { useOrderSubmission } from './useOrderSubmission';

// Desde lg la tarjeta «Producto» (x = 64, 727 de ancho) y el ticket (x = 832, 537 de ancho) conservan su ancho y llevan
// su centro a la fracción del wireframe CARRITO.
const CARD_POSITION_CLASS = 'lg:relative lg:w-[727px] lg:wf-cx-427.5';
// El ticket arranca 8,53 px más abajo que la tarjeta y termina 7,68 px más arriba.
const SUMMARY_CLASS = 'lg:relative lg:w-[537px] lg:wf-cx-1100.5 lg:mt-[8.53px] lg:mb-[7.68px]';

const STEP_SUBTITLES = {
  cart: 'Revisa tus productos antes de continuar',
  form: 'Completa tus datos para enviar el pedido por WhatsApp',
};

const PAGE_CLASS = 'px-4 pb-16 sm:px-6 lg:px-0 lg:pb-[127px]';
const STATUS_LINE_CLASS = `font-heading text-2xl leading-none ${CARD_POSITION_CLASS}`;

// Desde lg las dos piezas comparten la celda: cada una se ubica por su centro desde el borde izquierdo del lienzo.
function CartLayout({ main, summary }) {
  return (
    <div className="grid gap-10 lg:*:col-start-1 lg:*:row-start-1">
      {main}
      {summary}
    </div>
  );
}

/** Carrito (P-04), datos del pedido (P-05) y confirmación (P-06) en tres pasos sobre /carrito (RF-07 a RF-11). */
export default function CartPage() {
  const { ids, remove } = useCart();
  const [announcement, announce] = useState('');
  const { status, items, total, verify, announceLost } = useCartItems(announce);
  const order = useOrderSubmission({ items, total, verify, announceLost });
  const [step, setStep] = useState('cart');
  const titleRef = useRef(null);
  // El título no se desmonta entre pasos: recibe el foco cuando desaparece el control que lo tenía (WCAG 2.4.3).
  const focusTitle = () => titleRef.current?.focus();

  if (order.status === 'done') {
    return (
      <div className={`${PAGE_CLASS} pt-12`}>
        <OrderConfirmation order={order.result.pedido} whatsappUrl={order.result.whatsapp_url} />
      </div>
    );
  }

  const isEmpty = status === 'success' && !items.length;
  // Un carrito vaciado en el paso de datos vuelve a empezar por la revisión cuando recibe otra prenda.
  if (isEmpty && step !== 'cart') setStep('cart');

  const removeItem = (id) => {
    if (items.length === 1) focusTitle();
    remove(id);
  };
  const backToCart = () => {
    order.dismissError();
    setStep('cart');
    focusTitle();
  };
  const submitOrder = async (customer) => {
    const lostIds = await order.submit(customer);
    // La verificación al enviar puede vaciar el carrito y desmontar el formulario con el foco dentro.
    if (lostIds.length && ids.every((id) => lostIds.includes(id))) backToCart();
  };

  const renderContent = () => {
    if (status === 'loading') return <p className={STATUS_LINE_CLASS}>Cargando tu carrito…</p>;
    if (status === 'error') {
      return (
        <p role="alert" className={STATUS_LINE_CLASS}>
          No pudimos cargar tu carrito. Recarga la página para intentarlo de nuevo.
        </p>
      );
    }
    if (isEmpty) return <CartLayout main={<CartItemList items={items} onRemove={removeItem} className={CARD_POSITION_CLASS} />} />;
    if (step === 'form') {
      return (
        <CartLayout
          main={
            <CheckoutForm
              sending={order.status === 'sending'}
              submitError={order.error}
              onSubmit={submitOrder}
              onBack={backToCart}
              className={CARD_POSITION_CLASS}
            />
          }
          summary={<CartSummary items={items} total={total} showItems className={SUMMARY_CLASS} />}
        />
      );
    }
    return (
      <CartLayout
        main={<CartItemList items={items} onRemove={removeItem} className={CARD_POSITION_CLASS} />}
        summary={
          <CartSummary items={items} total={total} className={SUMMARY_CLASS}>
            <div className="mt-16 flex justify-center lg:mt-[188.03px] lg:pl-[13px]">
              <Button type="button" size="lg" onClick={() => setStep('form')} className="w-full max-w-[429px] lg:min-h-[79.33px] lg:pb-[4.38px] lg:text-[2.5rem]">
                Confirmar Compra
              </Button>
            </div>
          </CartSummary>
        }
      />
    );
  };

  return (
    <div className={`${PAGE_CLASS} pt-12 lg:pt-[92px]`}>
      <header className="mb-8 lg:mb-[39px]">
        <h1 ref={titleRef} tabIndex={-1} className="font-display text-[2.5rem] leading-none uppercase sm:text-5xl lg:relative lg:w-fit lg:wf-cx-251">
          Mi carrito
        </h1>
        <p className="mt-4 text-lg leading-none font-semibold [font-variation-settings:'opsz'_14] sm:text-2xl lg:relative lg:mt-[23px] lg:w-fit lg:wf-cx-306.25">{STEP_SUBTITLES[step]}</p>
      </header>
      {renderContent()}
      {step === 'cart' && status !== 'error' && <RecommendedProducts excludedIds={ids} onFocusLost={focusTitle} announce={announce} />}
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
