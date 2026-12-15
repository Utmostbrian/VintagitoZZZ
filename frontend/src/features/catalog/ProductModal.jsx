import { useCallback, useEffect, useMemo, useState } from 'react';
import { productJsonLd } from '@vintagitozzz/database/seo';
import { useLocation, useSearchParams } from 'react-router';
import { catalogPath, productPath, siteUrl } from '@/components/seo/paths';
import { SeoHead } from '@/components/seo/SeoHead';
import { useBrand } from '@/components/seo/useBrand';
import { StockBadge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Presence } from '@/components/ui/Presence';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { useAsync } from '@/hooks/useAsync';
import { EVENT_NAMES, track } from '@/lib/analytics';
import { env } from '@/lib/env';
import { formatPrice } from '@/lib/money';
import { getProduct } from '@/services/productService';
import { publicImageUrl } from '@/utils/cloudinary';
import { ConditionMeter } from './ConditionMeter';
import { PRODUCT_QUERY_PARAM } from './productLink';
import { useAddToCart } from './useAddToCart';

// Desde lg la foto ocupa 496 de las 917 partes del ancho que la ventana estirada deja a sus dos columnas; bajo lg, 363,7 de
// los 892 px del lienzo móvil. Foto y miniaturas guardan la proporción del wireframe, así la ficha es igual en cada prenda.
const GALLERY_SIZES = '(min-width: 1024px) 54vw, 41vw';
const THUMBNAIL_SIZES = '144px';
// Desde lg la ficha es la ventana de 1076×989 del SVG Ventana emergente medida en --wf-px, un px del wireframe: entra
// entera en el alto de la pantalla (menos los 128 px que el Modal deja arriba y abajo y su borde) sin pasar del ancho
// que tendría en el lienzo de 1440 px, así no hace falta scroll y se ve igual en cada prenda.
// Bajo lg es la caja de 791×664 del SVG «02 · Catálogo _ Ventana MÓVIL», en px del lienzo de 892 (así su contenido usa las
// medidas del SVG sin prefijo): queda bajo los filtros, a 777,5 px del borde superior, y si la pantalla es baja sube hasta
// dejar a la vista la huella, que asoma 48,94 px.
// El marco mide el ancho del lienzo (no el w-full del Modal) para que el respaldo de mobile-canvas sin zoom fluido lo centre.
const PRODUCT_DIALOG_FRAME =
  'mobile-canvas max-lg:pointer-events-none max-lg:absolute max-lg:inset-x-0 max-lg:w-[calc(var(--mobile-wireframe-width)*1px)] max-lg:top-(--modal-top) max-lg:[--modal-top:max(48.94px,min(777.525px,calc(var(--viewport-height)-663.604px)))] max-lg:[--modal-max-height:calc(var(--viewport-height)-var(--modal-top))] max-lg:[--paw-top:-48.94px] max-lg:[--paw-right:16.38px] max-lg:[--paw-width:123.29px] lg:w-[calc(1076*var(--wf-px))] lg:[--wf-px:min(calc(100vw_/_var(--design-scale)_/_1440),calc((var(--viewport-height)_-_134px)_/_987))]';
const PRODUCT_DIALOG_BOX =
  'max-lg:pointer-events-auto max-lg:ml-[52px] max-lg:w-[791.192px] max-lg:max-h-(--modal-max-height) max-lg:rounded-[39.6px] max-lg:border-[2.2px] lg:rounded-(--radius-modal)';
const STATUS_MESSAGE_CLASS = 'px-[51.328px] py-[57.193px] text-center text-[24px] lg:px-6 lg:py-16 lg:text-lg';

function Gallery({ title, images }) {
  const [selected, setSelected] = useState(0);
  return (
    <div className="flex flex-col gap-[16.137px] lg:gap-[calc(36*var(--wf-px))]">
      <ResponsiveImage
        source={images[selected]}
        alt={`${title}, foto ${selected + 1}`}
        width={496}
        height={647}
        sizes={GALLERY_SIZES}
        priority
        className="aspect-[363.699/403.295] w-full object-cover lg:aspect-[496/647]"
      />
      {images.length > 1 && (
        // Tres miniaturas a la vista, como en el wireframe; las demás fotos se recorren de lado sin agregar filas. Bajo lg el
        // carrusel deja aire alrededor para que el desplazamiento no recorte el área táctil de 44 px de cada miniatura.
        <ul className="grid auto-cols-[calc((100%-2*23.4645px)/3)] grid-flow-col gap-[23.4645px] overflow-x-auto max-lg:[--tap-bleed:max(0px,calc((44px/var(--design-scale)-103.39px)/2))] max-lg:-m-(--tap-bleed) max-lg:p-(--tap-bleed) lg:auto-cols-[calc((100%-64*var(--wf-px))/3)] lg:gap-[calc(32*var(--wf-px))]">
          {images.map((image, index) => (
            <li key={image}>
              <button
                type="button"
                aria-label={`Ver foto ${index + 1}`}
                aria-pressed={selected === index}
                onClick={() => setSelected(index)}
                className="block w-full max-lg:tap-area"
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

const ADD_CLASS = 'bg-ink text-paper hover:bg-strong active:bg-strong';
const IN_CART_CLASS = 'border-[3px] border-ink bg-paper text-ink max-lg:text-[26px] lg:text-[calc(30*var(--wf-px))]';

function CartAction({ product }) {
  const { inCart, addToCart } = useAddToCart(product);
  if (product.estado_stock !== 'disponible') {
    return <StockBadge status={product.estado_stock} className="self-start px-4 py-2 text-2xl" />;
  }
  // «Agregar» negro pasa a «Ya está en el carrito» blanco con borde al agregar (pedido del 15/12/2026).
  return (
    <button
      type="button"
      onClick={addToCart}
      disabled={inCart}
      className={`h-[76.26px] w-full rounded-xl text-[40px] max-lg:tap-area max-lg:pb-[8.86px] max-lg:font-heading lg:h-[calc(77*var(--wf-px))] lg:max-w-[calc(336*var(--wf-px))] lg:text-[calc(36*var(--wf-px))] lg:font-semibold ${inCart ? IN_CART_CLASS : ADD_CLASS}`}
    >
      {inCart ? 'Ya está en el carrito' : 'Agregar'}
    </button>
  );
}

// Mismo Product y migas que el HTML del Core API para bots, solo con los campos públicos de la prenda.
function ProductSeo({ product }) {
  const brand = useBrand();
  if (!brand) return null;
  const { estilo_id: style, coleccion_id: collection } = product;
  const path = productPath(product._id);
  const description = product.descripcion || brand.description;
  const breadcrumbs = [
    style && { name: style.nombre, path: catalogPath(style.slug) },
    style && collection && { name: collection.nombre, path: catalogPath(style.slug, collection.slug) },
    { name: product.titulo, path },
  ].filter(Boolean);
  const offer = productJsonLd({
    name: product.titulo,
    description,
    sku: product.sku,
    url: siteUrl(path),
    images: product.imagenes.map((source) => publicImageUrl(source)),
    price: product.precio,
    currency: env.currencyCode,
    inStock: product.estado_stock === 'disponible',
  });
  const [cover] = product.imagenes;
  return (
    <SeoHead
      type="product"
      path={path}
      title={product.titulo}
      description={description}
      image={cover && { source: cover, alt: product.titulo }}
      breadcrumbs={breadcrumbs}
      jsonLd={[offer]}
    />
  );
}

function ProductDetails({ product }) {
  const { pecho, largo } = product.medidas_cm ?? {};
  return (
    <div className="grid grid-cols-[363.699px_299.905px] gap-x-[31.531px] pt-[57.193px] pb-[79.19px] pl-[51.328px] lg:grid-cols-[calc(496*var(--wf-px))_1fr] lg:gap-[calc(43*var(--wf-px))] lg:pt-[calc(78*var(--wf-px))] lg:pr-[calc(40*var(--wf-px))] lg:pb-[calc(84.5*var(--wf-px))] lg:pl-[calc(70*var(--wf-px))]">
      <ProductSeo product={product} />
      <Gallery key={product._id} title={product.titulo} images={product.imagenes} />
      <div className="flex h-[522.822px] flex-col text-[24px] leading-[31px] lg:h-[calc(760*var(--wf-px))] lg:text-[calc(32.5*var(--wf-px))] lg:leading-[calc(42*var(--wf-px))]">
        <p aria-hidden="true" className="-mt-[6.708px] font-display text-[25.65px] leading-[47px] lg:-mt-[calc(9.5*var(--wf-px))] lg:uppercase lg:max-w-[calc(310*var(--wf-px))] lg:text-[calc(42*var(--wf-px))] lg:leading-[calc(52*var(--wf-px))]">
          {product.titulo}
        </p>
        <div className="mt-[52.73px] lg:mt-[calc(123*var(--wf-px))]">
          {product.talla_etiqueta && <p>{`Talla: ${product.talla_etiqueta}`}</p>}
          {product.condicion && <ConditionMeter value={product.condicion} />}
          {largo != null && <p>{`Largo: ${largo} cm`}</p>}
          {pecho != null && <p>{`Ancho: ${pecho} cm`}</p>}
        </div>
        <p className="mt-auto flex items-baseline gap-3 font-medium lg:gap-[calc(24*var(--wf-px))]">
          Precio: <span className="text-[48px] leading-none lg:text-[calc(64*var(--wf-px))] lg:tracking-[calc(3*var(--wf-px))]">{formatPrice(product.precio)}</span>
        </p>
        <div className="mt-[49.76px] max-lg:mb-[18.34px] lg:mt-[calc(24.5*var(--wf-px))]">
          <CartAction product={product} />
        </div>
      </div>
    </div>
  );
}

function ProductDialog({ productId, onClose }) {
  const product = useAsync(() => getProduct(productId), [productId]);

  useEffect(() => {
    if (product.status === 'success') track(EVENT_NAMES.viewItem, { product: product.data });
  }, [product.status, product.data]);

  const notFound = product.status === 'error' && product.error?.status === 404;
  const titles = { loading: 'Cargando prenda', error: notFound ? 'Prenda no disponible' : 'No pudimos cargar la prenda' };

  return (
    <Modal open onClose={onClose} classNames={{ frame: PRODUCT_DIALOG_FRAME, box: PRODUCT_DIALOG_BOX }} title={product.status === 'success' ? product.data.titulo : titles[product.status]}>
      {product.status === 'loading' && (
        <p role="status" className={STATUS_MESSAGE_CLASS}>
          Cargando prenda…
        </p>
      )}
      {product.status === 'error' && (
        <p role="alert" className={STATUS_MESSAGE_CLASS}>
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
