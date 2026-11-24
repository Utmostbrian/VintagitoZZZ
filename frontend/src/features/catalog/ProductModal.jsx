import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { StockBadge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Presence } from '@/components/ui/Presence';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { useAsync } from '@/hooks/useAsync';
import { EVENT_NAMES, track } from '@/lib/analytics';
import { formatPrice } from '@/lib/money';
import { getProduct } from '@/services/productService';
import { ConditionMeter } from './ConditionMeter';
import { PRODUCT_QUERY_PARAM } from './productLink';
import { useAddToCart } from './useAddToCart';

// Desde lg la foto ocupa 496 de las 917 partes del ancho que la ventana estirada deja a sus dos columnas.
const GALLERY_SIZES = '(min-width: 1024px) 54vw, (min-width: 768px) 496px, 100vw';
const THUMBNAIL_SIZES = '144px';

function Gallery({ title, images }) {
  const [selected, setSelected] = useState(0);
  return (
    <div className="flex flex-col gap-9">
      <ResponsiveImage
        source={images[selected]}
        alt={`${title}, foto ${selected + 1}`}
        width={496}
        height={647}
        sizes={GALLERY_SIZES}
        priority
        className="aspect-[496/647] w-full object-cover lg:aspect-auto lg:h-[647px]"
      />
      {images.length > 1 && (
        <ul className="grid grid-cols-3 gap-8">
          {images.map((image, index) => (
            <li key={image}>
              <button
                type="button"
                aria-label={`Ver foto ${index + 1}`}
                aria-pressed={selected === index}
                onClick={() => setSelected(index)}
                className="block w-full"
              >
                <ResponsiveImage source={image} alt="" width={144} height={141} sizes={THUMBNAIL_SIZES} className="aspect-[144/141] w-full object-cover lg:aspect-auto lg:h-[141px]" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CartAction({ product }) {
  const { inCart, addToCart } = useAddToCart(product);
  if (product.estado_stock !== 'disponible') {
    return <StockBadge status={product.estado_stock} className="self-start px-4 py-2 text-2xl" />;
  }
  return (
    <button
      type="button"
      onClick={addToCart}
      disabled={inCart}
      className="h-[77px] w-full max-w-[336px] rounded-xl bg-ink text-[2rem] text-paper lg:text-[36px] lg:font-semibold hover:bg-strong disabled:opacity-60"
    >
      {inCart ? 'Ya está en el carrito' : 'Llevar al Carrito'}
    </button>
  );
}

function ProductDetails({ product }) {
  const { pecho, largo } = product.medidas_cm ?? {};
  return (
    <div className="grid gap-8 px-6 pt-16 pb-8 sm:px-10 md:grid-cols-[minmax(0,496px)_1fr] md:gap-[43px] md:pt-[78px] md:pr-10 md:pb-[84.5px] md:pl-[70px] lg:grid-cols-[496fr_421fr]">
      <Gallery key={product._id} title={product.titulo} images={product.imagenes} />
      <div className="flex flex-col text-2xl lg:h-[760px] lg:text-[32.5px] lg:leading-[42px]">
        <p aria-hidden="true" className="max-w-[310px] font-display text-[3.5rem] leading-none uppercase lg:-mt-[9.5px] lg:text-[2rem] lg:leading-[59px]">
          {product.titulo}
        </p>
        <div className="mt-10 lg:mt-[123px]">
          {product.talla_etiqueta && <p>{`Talla ${product.talla_etiqueta}`}</p>}
          {product.condicion && <ConditionMeter value={product.condicion} />}
          {largo != null && <p>{`Largo: ${largo} cm`}</p>}
          {pecho != null && <p>{`Ancho: ${pecho} cm`}</p>}
        </div>
        <p className="mt-10 flex items-baseline gap-6 md:mt-auto lg:font-medium">
          Precio: <span className="text-[4rem] leading-none lg:tracking-[3px]">{formatPrice(product.precio)}</span>
        </p>
        <div className="mt-8 lg:mt-[24.5px]">
          <CartAction product={product} />
        </div>
      </div>
    </div>
  );
}

function ProductDialog({ productId, onClose }) {
  const product = useAsync(() => getProduct(productId), [productId]);

  useEffect(() => {
    if (product.status === 'success') track(EVENT_NAMES.viewItem, { product_id: product.data._id, precio: product.data.precio });
  }, [product.status, product.data]);

  const notFound = product.status === 'error' && product.error?.status === 404;
  const titles = { loading: 'Cargando prenda', error: notFound ? 'Prenda no disponible' : 'No pudimos cargar la prenda' };

  return (
    <Modal open onClose={onClose} title={product.status === 'success' ? product.data.titulo : titles[product.status]}>
      {product.status === 'loading' && (
        <p role="status" className="px-6 py-16 text-center text-lg">
          Cargando prenda…
        </p>
      )}
      {product.status === 'error' && (
        <p role="alert" className="px-6 py-16 text-center text-lg">
          {notFound ? 'Esta prenda ya no está publicada.' : 'No pudimos cargar la prenda. Cierra la ventana e intenta otra vez.'}
        </p>
      )}
      {product.status === 'success' && <ProductDetails product={product.data} />}
    </Modal>
  );
}

/**
 * Ficha de prenda (P-03) en ventana sobre la página actual, abierta con ?prenda=<id>
 * (RF-04, RF-25). Cerrarla quita el parámetro y deja la página como estaba; la ficha sigue montada mientras se
 * desvanece. Cada apertura, también con «Atrás», monta su propia ficha, que vuelve a cargar y registrar view_item.
 */
export function ProductModal() {
  const [params, setParams] = useSearchParams();
  const productId = params.get(PRODUCT_QUERY_PARAM);
  const close = useCallback(
    () =>
      setParams((current) => {
        const next = new URLSearchParams(current);
        next.delete(PRODUCT_QUERY_PARAM);
        return next;
      }),
    [setParams],
  );
  const { key: locationKey } = useLocation();
  const opened = useMemo(() => (productId ? { productId, locationKey } : null), [productId, locationKey]);
  return (
    <Presence when={opened}>{(shown) => <ProductDialog key={shown.locationKey} productId={shown.productId} onClose={close} />}</Presence>
  );
}
