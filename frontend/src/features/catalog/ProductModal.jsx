import { useCallback, useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { StockBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Modal } from '@/components/ui/Modal';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { Skeleton } from '@/components/ui/Skeleton';
import { useSite } from '@/context/SiteContext';
import { useAsync } from '@/hooks/useAsync';
import { useCart } from '@/hooks/useCart';
import { EVENT_NAMES, track } from '@/lib/analytics';
import { formatPrice } from '@/lib/money';
import { getProduct } from '@/services/productService';
import { ConditionMeter } from './ConditionMeter';
import { PRODUCT_QUERY_PARAM, productShareUrl } from './productLink';

const GALLERY_SIZES = '(min-width: 768px) 496px, 100vw';
const THUMBNAIL_SIZES = '144px';

function Gallery({ title, images }) {
  const [selected, setSelected] = useState(0);
  return (
    <div className="flex flex-col gap-4">
      <ResponsiveImage
        source={images[selected]}
        alt={`${title}, foto ${selected + 1}`}
        width={496}
        height={540}
        sizes={GALLERY_SIZES}
        priority
        className="aspect-[496/540] w-full border-2 border-ink object-cover"
      />
      {images.length > 1 && (
        <ul className="grid grid-cols-3 gap-4">
          {images.map((image, index) => (
            <li key={image}>
              <button
                type="button"
                aria-label={`Ver foto ${index + 1}`}
                aria-pressed={selected === index}
                onClick={() => setSelected(index)}
                className={`block w-full border-2 ${selected === index ? 'border-ink' : 'border-line'}`}
              >
                <ResponsiveImage source={image} alt="" width={144} height={141} sizes={THUMBNAIL_SIZES} className="aspect-[144/141] w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CartAction({ product }) {
  const { add, has } = useCart();
  if (product.estado_stock !== 'disponible') {
    return <StockBadge status={product.estado_stock} className="self-start px-4 py-2 text-2xl" />;
  }
  const inCart = has(product._id);
  const addToCart = () => {
    add(product._id);
    track(EVENT_NAMES.addToCart, { product_id: product._id, precio: product.precio });
  };
  return (
    <button
      type="button"
      onClick={addToCart}
      disabled={inCart}
      className="min-h-14 rounded-xl bg-ink px-8 font-heading text-2xl text-paper hover:bg-strong disabled:opacity-60 lg:text-[2rem]"
    >
      {inCart ? 'Ya está en el carrito' : 'Llevar al Carrito'}
    </button>
  );
}

function ProductDetails({ product }) {
  const location = useLocation();
  const { data: siteData } = useSite();
  const style = siteData?.styles.find((item) => item._id === product.estilo_id);
  const collection = style?.colecciones?.find((item) => item._id === product.coleccion_id);
  const { pecho, largo } = product.medidas_cm ?? {};
  const canShare = typeof navigator.share === 'function';

  const share = () => navigator.share({ title: product.titulo, url: productShareUrl(location, product._id) }).catch(() => {});

  return (
    <div className="grid gap-8 px-6 pt-16 pb-8 sm:px-10 md:grid-cols-[minmax(0,496px)_1fr] md:pt-10 lg:gap-12">
      <Gallery key={product._id} title={product.titulo} images={product.imagenes} />
      <div className="flex flex-col gap-3 text-xl lg:text-[2rem] lg:leading-tight">
        <p aria-hidden="true" className="font-display text-4xl uppercase lg:text-[3.5rem]">
          {product.titulo}
        </p>
        {product.talla_etiqueta && <p>{`Talla ${product.talla_etiqueta}`}</p>}
        {product.condicion && <ConditionMeter value={product.condicion} />}
        {largo != null && <p>{`Largo: ${largo} cm`}</p>}
        {pecho != null && <p>{`Ancho: ${pecho} cm`}</p>}
        {style && <p>{`Estilo: ${style.nombre}`}</p>}
        {collection && <p>{`Colección: ${collection.nombre}`}</p>}
        {product.descripcion && <p className="text-lg">{product.descripcion}</p>}
        {product.detalles_uso && <p className="text-lg">{product.detalles_uso}</p>}
        <p className="mt-2 flex items-baseline gap-4">
          Precio: <span className="font-heading text-5xl lg:text-[4rem]">{formatPrice(product.precio)}</span>
        </p>
        <p className="text-base">Pieza única: solo hay una unidad de esta prenda.</p>
        <CartAction product={product} />
        {canShare && (
          <Button variant="outline" size="sm" onClick={share} className="self-start">
            <Icon name="share" className="size-5" />
            Compartir
          </Button>
        )}
        {product.publicaciones?.length > 0 && (
          <ul className="flex flex-col gap-2 text-base">
            {product.publicaciones.map((post) => (
              <li key={post.url}>
                <a href={post.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 underline">
                  <Icon name={post.plataforma} className="size-5" />
                  <span className="capitalize">{`Verla en ${post.plataforma}`}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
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
    <Modal open onClose={onClose} title={product.status === 'success' ? product.data.titulo : titles[product.status]} hideTitle>
      {product.status === 'loading' && <Skeleton className="m-10 h-[540px]" />}
      {product.status === 'error' && (
        <div role="alert" className="flex flex-col items-center gap-4 px-6 py-16 text-center">
          <p className="text-lg">{notFound ? 'Esta prenda ya no está publicada.' : 'No pudimos cargar la prenda. Intenta otra vez.'}</p>
          {!notFound && <Button onClick={product.reload}>Reintentar</Button>}
        </div>
      )}
      {product.status === 'success' && <ProductDetails product={product.data} />}
    </Modal>
  );
}

/**
 * Ficha de prenda (P-03) en ventana sobre la página actual, abierta con ?prenda=<id>
 * (RF-04, RF-14, RF-25). Cerrarla quita el parámetro y deja la página como estaba.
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
  if (!productId) return null;
  return <ProductDialog key={productId} productId={productId} onClose={close} />;
}
