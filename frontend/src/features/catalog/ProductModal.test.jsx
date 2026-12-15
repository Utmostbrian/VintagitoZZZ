import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { productJsonLd } from '@vintagitozzz/database/seo';
import { afterEach, describe, expect, it } from 'vitest';
import { env } from '@/lib/env';
import { db } from '@/mocks/db';
import { stubExitAnimation } from '@/test/exitAnimation';
import { acceptGa4, gaEvent, resetGa4 } from '@/test/ga4';
import { canonicalUrl, jsonLdOfType, metaContent } from '@/test/head';
import { publicImageUrl } from '@/utils/cloudinary';
import CatalogPage from './CatalogPage';
import { renderCatalogRoute } from './testing';

const available = () => db.products.find((product) => product.estado_stock === 'disponible');
const openProduct = (product) =>
  renderCatalogRoute({ path: 'catalogo', element: <CatalogPage />, url: `/catalogo?prenda=${product._id}` });

describe('ProductModal (P-03)', () => {
  it('abre la ficha con ?prenda y oculta los campos que la prenda no tiene (RF-04)', async () => {
    const product = available();
    Object.assign(product, { talla_etiqueta: null, condicion: null, medidas_cm: null });
    openProduct(product);
    const dialog = await screen.findByRole('dialog', { name: product.titulo });
    expect(within(dialog).getByRole('button', { name: 'Agregar' })).toBeEnabled();
    // El fondo que da el cursor también responde al dedo, que no tiene hover.
    expect(within(dialog).getByRole('button', { name: 'Agregar' })).toHaveClass('hover:bg-strong', 'active:bg-strong');
    expect(within(dialog).queryByText(/talla/i)).not.toBeInTheDocument();
    expect(within(dialog).queryByText(/largo/i)).not.toBeInTheDocument();
  });

  it('con más de tres fotos las miniaturas siguen en una fila de tres a la vista (hot fix 26/11/2026)', async () => {
    const product = available();
    product.imagenes = [...product.imagenes, ...product.imagenes.map((image) => `${image}-extra`)];
    openProduct(product);
    const dialog = await screen.findByRole('dialog', { name: product.titulo });
    const thumbnails = within(dialog).getByRole('button', { name: 'Ver foto 1' }).closest('ul');
    expect(thumbnails).toHaveClass('grid-flow-col', 'auto-cols-[calc((100%-2*23.4645px)/3)]', 'overflow-x-auto');
  });

  it('muestra talla, estado y medidas con los rótulos del wireframe Detalle de producto (RF-04)', async () => {
    const product = available();
    Object.assign(product, { talla_etiqueta: 'L - XL', condicion: 10, medidas_cm: { pecho: 69, largo: 74, cintura: null } });
    openProduct(product);
    const dialog = await screen.findByRole('dialog', { name: product.titulo });
    expect(within(dialog).getByText('Talla: L - XL')).toBeInTheDocument();
    expect(within(dialog).getByText('Estado: 10/10')).toBeInTheDocument();
    expect(within(dialog).getByText('Largo: 74 cm')).toBeInTheDocument();
    expect(within(dialog).getByText('Ancho: 69 cm')).toBeInTheDocument();
    expect(within(dialog).queryByText(/cintura/i)).not.toBeInTheDocument();
  });

  it('muestra solo lo que tiene el wireframe Ventana emergente', async () => {
    const product = available();
    product.descripcion = 'Descripción de prueba';
    openProduct(product);
    const dialog = await screen.findByRole('dialog', { name: product.titulo });
    expect(within(dialog).getByText('Precio:')).toBeInTheDocument();
    [/pieza única/i, /^Estilo:/, /^Colección:/, /^Verla en/i].forEach((text) => expect(within(dialog).queryByText(text)).not.toBeInTheDocument());
    expect(within(dialog).queryByText(product.descripcion)).not.toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: 'Compartir' })).not.toBeInTheDocument();
  });

  // Columnas fluidas (24/11/2026): la ventana se estira y la foto y los datos reparten el ancho como en el SVG (496 y
  // 421 px). Las fotos y la columna de datos guardan su alto del wireframe para que la tarjeta mida sus 992 px.
  it('desde lg la ficha entra entera en la pantalla: todo se mide en px del wireframe y foto y miniaturas guardan su proporción', async () => {
    const product = available();
    product.imagenes = [product.imagenes[0], product.imagenes[0], product.imagenes[0]];
    openProduct(product);
    const dialog = await screen.findByRole('dialog', { name: product.titulo });
    const photo = within(dialog).getByRole('img', { name: `${product.titulo}, foto 1` });
    const layout = photo.closest('.grid');
    expect(dialog).toHaveClass('lg:w-[calc(1076*var(--wf-px))]');
    expect(dialog.className).toMatch(/lg:\[--wf-px:min\(.*var\(--viewport-height\).*\)\]/);
    expect(layout).toHaveClass('lg:grid-cols-[calc(496*var(--wf-px))_1fr]', 'lg:pt-[calc(78*var(--wf-px))]', 'lg:pb-[calc(84.5*var(--wf-px))]');
    expect(photo).toHaveClass('lg:aspect-[496/647]');
    expect(photo.className).not.toMatch(/lg:h-|aspect-auto/);
    expect(photo).toHaveAttribute('sizes', expect.stringMatching(/^\(min-width: 1024px\) 54vw,/));
    const thumbnail = within(dialog).getByRole('button', { name: 'Ver foto 1' }).querySelector('img');
    expect(thumbnail).toHaveClass('aspect-[144/141]');
    expect(thumbnail.className).not.toMatch(/lg:h-|aspect-auto/);
    expect(layout.lastElementChild).toHaveClass('lg:h-[calc(760*var(--wf-px))]');
  });

  // Ventana MÓVIL (30/11/2026): bajo lg la ficha es la caja del SVG «02 · Catálogo _ Ventana MÓVIL» en px del lienzo de
  // 892: 791×664 en x=52, bajo los filtros (y=777,5) y la huella en su esquina; con poco alto sube hasta dejar ver la huella.
  it('bajo lg la ficha se dibuja en el lienzo móvil con la caja, la posición y la huella del wireframe', async () => {
    const product = available();
    openProduct(product);
    const dialog = await screen.findByRole('dialog', { name: product.titulo });
    expect(dialog).toHaveClass(
      'mobile-canvas',
      'max-lg:absolute',
      'max-lg:inset-x-0',
      'max-lg:top-(--modal-top)',
      'max-lg:pointer-events-none',
      'max-lg:[--paw-top:-48.94px]',
      'max-lg:[--paw-right:16.38px]',
      'max-lg:[--paw-width:123.29px]',
    );
    expect(dialog.className).toMatch(/max-lg:\[--modal-top:max\(48\.94px,min\(777\.525px,calc\(var\(--viewport-height\)-663\.604px\)\)\)\]/);
    expect(dialog.className).toMatch(/max-lg:\[--modal-max-height:calc\(var\(--viewport-height\)-var\(--modal-top\)\)\]/);
    expect(dialog.firstElementChild).toHaveClass(
      'max-lg:ml-[52px]',
      'max-lg:w-[791.192px]',
      'max-lg:max-h-(--modal-max-height)',
      'max-lg:border-[2.2px]',
      'max-lg:rounded-[39.6px]',
      'lg:rounded-(--radius-modal)',
      'max-lg:pointer-events-auto',
    );
  });

  // Sin división de longitudes en zoom (Firefox, Safari anterior a 18.2) mobile-canvas fija el ancho del lienzo y lo
  // centra, pero el w-full del marco del Modal le ganaba: el marco ocupaba la ventana y la huella se separaba de la caja.
  it('bajo lg el marco de la ficha mide el ancho del lienzo para que la huella monte la caja también sin zoom fluido', async () => {
    const product = available();
    openProduct(product);
    const dialog = await screen.findByRole('dialog', { name: product.titulo });
    expect(dialog).toHaveClass('max-lg:w-[calc(var(--mobile-wireframe-width)*1px)]');
  });

  it('bajo lg la foto va a la izquierda con tres miniaturas debajo y el título, los datos y el precio a la derecha', async () => {
    const product = available();
    product.imagenes = [product.imagenes[0], product.imagenes[0], product.imagenes[0]];
    openProduct(product);
    const dialog = await screen.findByRole('dialog', { name: product.titulo });
    const photo = within(dialog).getByRole('img', { name: `${product.titulo}, foto 1` });
    const layout = photo.closest('.grid');
    expect(layout).toHaveClass('grid-cols-[363.699px_299.905px]', 'gap-x-[31.531px]', 'pt-[57.193px]', 'pl-[51.328px]', 'pb-[79.19px]');
    expect(photo).toHaveClass('aspect-[363.699/403.295]');
    expect(photo).toHaveAttribute('sizes', '(min-width: 1024px) 54vw, 41vw');
    expect(photo.parentElement).toHaveClass('gap-[16.137px]');
    const thumbnails = within(dialog).getByRole('button', { name: 'Ver foto 1' }).closest('ul');
    expect(thumbnails).toHaveClass('gap-[23.4645px]');
    const details = layout.lastElementChild;
    expect(details).toHaveClass('h-[522.822px]', 'text-[24px]', 'leading-[31px]');
    const title = within(details).getByText(product.titulo);
    expect(title).toHaveClass('-mt-[6.708px]', 'text-[25.65px]', 'leading-[47px]', 'lg:uppercase');
    expect(title).not.toHaveClass('uppercase');
    expect(title.nextElementSibling).toHaveClass('mt-[52.73px]');
    const price = within(details).getByText('Precio:');
    expect(price).toHaveClass('mt-auto', 'gap-3', 'font-medium');
    expect(price.firstElementChild).toHaveClass('text-[48px]', 'leading-none');
  });

  // Correcciones del 12/12/2026: «Agregar» también desde lg, en lugar de «Llevar al carrito».
  it('el botón dice «Agregar» en todas las pantallas y «Ya está en el carrito» después de agregar', async () => {
    const product = available();
    const user = userEvent.setup();
    openProduct(product);
    const dialog = await screen.findByRole('dialog', { name: product.titulo });
    const button = within(dialog).getByRole('button', { name: 'Agregar' });
    expect(button).toHaveClass('h-[76.26px]', 'w-full', 'max-lg:font-heading', 'text-[40px]', 'max-lg:tap-area', 'bg-ink', 'text-paper');
    expect(button).not.toHaveClass('font-heading');
    expect(within(dialog).queryByText(/Llevar al carrito/)).not.toBeInTheDocument();
    await user.click(button);
    expect(button).toBeDisabled();
    expect(button).toHaveTextContent(/^Ya está en el carrito$/);
    // Correcciones del 15/12/2026: al agregar pasa a blanco con borde.
    expect(button).toHaveClass('bg-paper', 'text-ink', 'border-ink');
    expect(button).not.toHaveClass('bg-ink');
  });

  // Las miniaturas del wireframe miden 37 px reales a 320 px de ancho: el carrusel deja aire alrededor para que su área
  // táctil de 44 px no quede recortada por el desplazamiento lateral.
  it('bajo lg cada miniatura tiene 44 px táctiles sin que el carrusel los recorte', async () => {
    const product = available();
    product.imagenes = [product.imagenes[0], product.imagenes[0], product.imagenes[0]];
    openProduct(product);
    const dialog = await screen.findByRole('dialog', { name: product.titulo });
    const thumbnails = within(dialog).getByRole('button', { name: 'Ver foto 1' }).closest('ul');
    expect(thumbnails.className).toMatch(/max-lg:\[--tap-bleed:max\(0px,calc\(\(44px\/var\(--design-scale\)-103\.39px\)\/2\)\)\]/);
    expect(thumbnails).toHaveClass('max-lg:-m-(--tap-bleed)', 'max-lg:p-(--tap-bleed)');
    within(thumbnails)
      .getAllByRole('button')
      .forEach((thumbnail) => expect(thumbnail).toHaveClass('max-lg:tap-area'));
  });

  it('una prenda reservada muestra su estado y no se puede llevar al carrito (RF-04)', async () => {
    const product = available();
    product.estado_stock = 'reservada';
    openProduct(product);
    const dialog = await screen.findByRole('dialog', { name: product.titulo });
    expect(within(dialog).getByText('Reservada')).toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: 'Agregar' })).not.toBeInTheDocument();
  });

  it('lleva la prenda al carrito una sola vez y registra view_item y add_to_cart (RF-07, RF-25)', async () => {
    const product = available();
    const user = userEvent.setup();
    openProduct(product);
    const dialog = await screen.findByRole('dialog', { name: product.titulo });
    await user.click(within(dialog).getByRole('button', { name: 'Agregar' }));
    expect(within(dialog).getByRole('button', { name: 'Ya está en el carrito' })).toBeDisabled();
    expect(JSON.parse(localStorage.getItem('vtz-carrito')).map((entry) => entry.id)).toEqual([product._id]);
    await waitFor(() => expect(db.events.map((event) => event.tipo)).toEqual(expect.arrayContaining(['view_item', 'add_to_cart'])));
  });


  describe('con el aviso de cookies aceptado', () => {
    afterEach(resetGa4);

    it('manda view_item y add_to_cart a GA4 con currency, value e items de la prenda (RF-25)', async () => {
      const product = available();
      const user = userEvent.setup();
      acceptGa4();
      openProduct(product);
      const dialog = await screen.findByRole('dialog', { name: product.titulo });
      await user.click(within(dialog).getByRole('button', { name: 'Agregar' }));
      const expected = {
        currency: env.currencyCode,
        value: product.precio,
        items: [{ item_id: product.sku, item_name: product.titulo, price: product.precio }],
      };
      await waitFor(() => expect(gaEvent('view_item')).toEqual(expected));
      expect(gaEvent('add_to_cart')).toEqual(expected);
    });
  });

  it('cambia la foto principal con las miniaturas', async () => {
    const product = db.products.find((item) => item.estado_stock === 'disponible' && item.imagenes.length > 1);
    const user = userEvent.setup();
    openProduct(product);
    const dialog = await screen.findByRole('dialog', { name: product.titulo });
    await user.click(within(dialog).getByRole('button', { name: 'Ver foto 2' }));
    expect(within(dialog).getByRole('img', { name: `${product.titulo}, foto 2` })).toBeInTheDocument();
  });


  it('cerrar la ficha quita ?prenda de la URL', async () => {
    const product = available();
    const user = userEvent.setup();
    const { router } = openProduct(product);
    const dialog = await screen.findByRole('dialog', { name: product.titulo });
    await user.click(within(dialog).getAllByRole('button', { name: 'Cerrar' }).at(-1));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(router.state.location.search).not.toContain('prenda');
  });

  // Animaciones suaves (24/11/2026): la URL ya no tiene ?prenda, pero la ficha se desvanece con su contenido.
  it('al cerrar la ficha se desvanece con la prenda adentro y luego se desmonta', async () => {
    const exit = stubExitAnimation();
    const product = available();
    const user = userEvent.setup();
    const { router } = openProduct(product);
    const dialog = await screen.findByRole('dialog', { name: product.titulo });
    await user.click(within(dialog).getAllByRole('button', { name: 'Cerrar' }).at(-1));
    expect(router.state.location.search).not.toContain('prenda');
    expect(screen.getByRole('dialog', { hidden: true, name: product.titulo })).toBeInTheDocument();
    await exit.finish();
    expect(screen.queryByRole('dialog', { hidden: true })).toBeNull();
  });

  // Volver con «Atrás» repite la key de la entrada del historial: la ficha igual se monta de nuevo (RF-25).
  it('reabrir la ficha con Atrás la vuelve a cargar y registra otro view_item', async () => {
    const product = available();
    const user = userEvent.setup();
    const viewItems = () => db.events.filter((event) => event.tipo === 'view_item');
    const { router } = openProduct(product);
    const dialog = await screen.findByRole('dialog', { name: product.titulo });
    await waitFor(() => expect(viewItems()).toHaveLength(1));
    await user.click(within(dialog).getAllByRole('button', { name: 'Cerrar' }).at(-1));
    await act(() => router.navigate(-1));
    await screen.findByRole('dialog', { name: product.titulo });
    await waitFor(() => expect(viewItems()).toHaveLength(2));
  });

  it('avisa si la prenda no existe', async () => {
    renderCatalogRoute({ path: 'catalogo', element: <CatalogPage />, url: '/catalogo?prenda=prd-inexistente' });
    expect(await screen.findByText(/esta prenda ya no está publicada/i)).toBeInTheDocument();
  });

  // La ventana se dibuja en el lienzo móvil de 892 px: con el text-lg de antes los avisos medirían unos 6,5 px en un
  // teléfono de 320. Bajo lg usan los 24 px del SVG y desde lg siguen como antes.
  const STATUS_MESSAGE_CLASSES = ['px-[51.328px]', 'py-[57.193px]', 'text-[24px]', 'lg:px-6', 'lg:py-16', 'lg:text-lg'];

  it('el aviso de carga de la ficha usa bajo lg las medidas del lienzo móvil', () => {
    openProduct(available());
    const dialog = screen.getByRole('dialog', { name: 'Cargando prenda' });
    expect(within(dialog).getByRole('status')).toHaveClass(...STATUS_MESSAGE_CLASSES);
  });

  it('el aviso de error de la ficha usa bajo lg las medidas del lienzo móvil', async () => {
    renderCatalogRoute({ path: 'catalogo', element: <CatalogPage />, url: '/catalogo?prenda=prd-inexistente' });
    const dialog = await screen.findByRole('dialog', { name: 'Prenda no disponible' });
    expect(within(dialog).getByRole('alert')).toHaveClass(...STATUS_MESSAGE_CLASSES);
  });

  it('la ficha abierta deja una sola cabecera: canónica /prenda/:id, Product con la moneda del sitio y sus migas', async () => {
    const product = available();
    const style = db.styles.find((item) => item._id === product.estilo_id);
    const collection = db.collections.find((item) => item._id === product.coleccion_id);
    const url = `${env.siteUrl}/prenda/${product._id}`;
    openProduct(product);
    await screen.findByRole('dialog', { name: product.titulo });

    await waitFor(() => expect(canonicalUrl()).toBe(url));
    expect(document.head.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    expect(document.title).toBe(`${product.titulo} | ${db.site.bloques.seo.titulo}`);
    expect(metaContent('property="og:type"')).toBe('product');
    // Igual que el Core API: solo los campos públicos de la proyección, nunca costo ni datos internos.
    expect(jsonLdOfType('Product')).toEqual(
      productJsonLd({
        name: product.titulo,
        description: product.descripcion || db.site.bloques.seo.texto,
        sku: product.sku,
        url,
        images: product.imagenes.map((source) => publicImageUrl(source)),
        price: product.precio,
        currency: env.currencyCode,
        inStock: true,
      }),
    );
    expect(jsonLdOfType('BreadcrumbList').itemListElement.map((crumb) => crumb.item)).toEqual([
      `${env.siteUrl}/`,
      `${env.siteUrl}/catalogo/${style.slug}`,
      `${env.siteUrl}/catalogo/${style.slug}/${collection.slug}`,
      url,
    ]);
  });

  it('una prenda vendida figura agotada para los buscadores', async () => {
    const product = db.products.find((item) => item.estado_stock === 'vendida' && item.estado_publicacion === 'publicada');
    openProduct(product);

    await waitFor(() => expect(jsonLdOfType('Product')?.offers.availability).toBe('https://schema.org/OutOfStock'));
  });
});
