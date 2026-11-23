import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useCart } from '@/hooks/useCart';
import { CartItemList } from './CartItemList';
import { CartSummary } from './CartSummary';
import { CheckoutForm } from './CheckoutForm';
import { OrderConfirmation } from './OrderConfirmation';
import { RecommendedProducts } from './RecommendedProducts';
import { useCartItems } from './useCartItems';
import { useOrderSubmission } from './useOrderSubmission';

const STEP_SUBTITLES = {
  cart: 'Revisa tus productos antes de continuar',
  form: 'Completa tus datos para enviar el pedido por WhatsApp',
};

const NOTICE_PANEL_CLASS = 'rounded-cart border-2 border-ink px-6 py-12 text-center';

function CartLayout({ main, summary }) {
  return <div className="grid gap-10 lg:grid-cols-[minmax(0,725fr)_minmax(0,536fr)]">{main}{summary}</div>;
}

function EmptyCart() {
  return (
    <div className={NOTICE_PANEL_CLASS}>
      <p className="font-heading text-3xl">Tu carrito está vacío</p>
      <p className="mt-2">Agrega prendas desde el catálogo para armar tu pedido.</p>
      <Button as={Link} to="/catalogo" className="mt-6">
        Ver catálogo
      </Button>
    </div>
  );
}

function LoadError({ onRetry }) {
  return (
    <div role="alert" className={NOTICE_PANEL_CLASS}>
      <p className="font-heading text-2xl">No pudimos cargar tu carrito.</p>
      <Button type="button" variant="outline" onClick={onRetry} className="mt-6">
        Reintentar
      </Button>
    </div>
  );
}

/** Carrito (P-04), datos del pedido (P-05) y confirmación (P-06) en tres pasos sobre /carrito (RF-07 a RF-11). */
export default function CartPage() {
  const { ids, remove } = useCart();
  const { status, items, total, reload, verify, announceLost } = useCartItems();
  const order = useOrderSubmission({ items, total, verify, announceLost });
  const [step, setStep] = useState('cart');
  const titleRef = useRef(null);
  // El título no se desmonta entre pasos: recibe el foco cuando desaparece el control que lo tenía (WCAG 2.4.3).
  const focusTitle = () => titleRef.current?.focus();

  if (order.status === 'done') {
    return (
      <div className="page-container py-12">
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
    setStep('cart');
    focusTitle();
  };
  const submitOrder = async (customer) => {
    const lostIds = await order.submit(customer);
    // La verificación al enviar puede vaciar el carrito y desmontar el formulario con el foco dentro.
    if (lostIds.length && ids.every((id) => lostIds.includes(id))) backToCart();
  };

  const renderContent = () => {
    if (status === 'loading') return <CartLayout main={<Skeleton className="h-96 rounded-cart" />} summary={<Skeleton className="h-96" />} />;
    if (status === 'error') return <LoadError onRetry={reload} />;
    if (isEmpty) return <EmptyCart />;
    if (step === 'form') {
      return (
        <CartLayout
          main={
            <CheckoutForm
              sending={order.status === 'sending'}
              submitError={order.error}
              onSubmit={submitOrder}
              onBack={backToCart}
            />
          }
          summary={<CartSummary items={items} total={total} showItems />}
        />
      );
    }
    return (
      <CartLayout
        main={<CartItemList items={items} onRemove={removeItem} />}
        summary={
          <CartSummary items={items} total={total}>
            <Button type="button" size="lg" onClick={() => setStep('form')} className="mt-24 w-full">
              Confirmar Compra
            </Button>
          </CartSummary>
        }
      />
    );
  };

  return (
    <div className="page-container py-12">
      <header className="mb-10">
        <h1 ref={titleRef} tabIndex={-1} className="font-display text-[2.5rem] uppercase sm:text-[3.6rem]">Mi carrito</h1>
        <p className="mt-2 text-lg sm:text-[1.4rem]">{STEP_SUBTITLES[step]}</p>
      </header>
      {renderContent()}
      {step === 'cart' && status !== 'error' && <RecommendedProducts excludedIds={ids} onFocusLost={focusTitle} />}
    </div>
  );
}
