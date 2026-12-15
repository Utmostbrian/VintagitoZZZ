import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, describe, expect, it } from 'vitest';
import { env } from '@/lib/env';
import { db } from '@/mocks/db';
import { server } from '@/mocks/server';
import { acceptGa4, gaEvent, resetGa4 } from '@/test/ga4';
import { canonicalUrl, jsonLdOfType, metaContent } from '@/test/head';
import CatalogPage from './CatalogPage';
import { renderCatalogRoute, scrollToGridEnd } from './testing';

const renderCatalog = (url = '/catalogo') => renderCatalogRoute({ path: 'catalogo', element: <CatalogPage />, url });
const cards = () => screen.queryAllByRole('article');
const listed = (product) => product.estado_stock !== 'vendida';
// El seed publica menos prendas disponibles que una página; con todas en stock el listado necesita la segunda.
const restockEveryGarment = () => db.products.forEach((product) => Object.assign(product, { estado_stock: 'disponible' }));
const failingNextPages = () =>
  http.get('*/api/productos', ({ request }) =>
    new URL(request.url).searchParams.get('cursor')
      ? HttpResponse.json({ error: { codigo: 'X', mensaje: 'caído' } }, { status: 503 })
      : undefined,
  );

describe('CatalogPage (P-02)', () => {
  afterEach(resetGa4);

  it('sin el bloque del catálogo en el sitio igual tiene su h1 (RNF-04)', async () => {
    delete db.site.bloques.catalogo;
    renderCatalog();
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: 'Catálogo' })).toBeInTheDocument();
  });

  it('muestra el banner del sitio y las prendas publicadas', async () => {
    renderCatalog();
    expect(await screen.findByRole('heading', { level: 1, name: db.site.bloques.catalogo.titulo })).toBeInTheDocument();
    expect(screen.getByText(db.site.bloques.catalogo.subtitulo)).toBeInTheDocument();
    await waitFor(() => expect(cards()).toHaveLength(db.products.filter(listed).length));
  });

  it('cada prenda crece con el mismo zoom de Nuestras Categorías bajo el cursor o el foco de teclado (hot feature 26/11/2026)', async () => {
    renderCatalog();
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    cards().forEach((card) =>
      expect(card.closest('li')).toHaveClass('transition-transform', 'pointer-fine:hover:scale-108', 'has-focus-visible:scale-108'),
    );
  });

  it('el carrito de la tarjeta agrega la prenda y abre su ficha para avisarle a la persona (hot fix 26/11/2026)', async () => {
    const user = userEvent.setup();
    renderCatalog();
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    const product = db.products.find((item) => item.estado_stock === 'disponible');
    await user.click(screen.getByRole('button', { name: `Agregar ${product.titulo} al carrito` }));
    const dialog = await screen.findByRole('dialog', { name: product.titulo });
    expect(within(dialog).getByRole('button', { name: 'Ya está en el carrito' })).toBeDisabled();
  });

  it('solo tiene los controles del wireframe: «Todo», Categorías y estilos, sin panel ni conteo (cambio 7)', async () => {
    renderCatalog();
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    expect(screen.getByRole('heading', { level: 2, name: 'Todo' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Categorías' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /filtros/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/\d+ resultados?/)).not.toBeInTheDocument();
  });

  // Correcciones del 15/12/2026: el rótulo negro nombra el tipo elegido y Categorías sigue debajo.
  it('con un tipo de prenda elegido el título «Todo» pasa a su nombre', async () => {
    renderCatalog('/catalogo?tipo=camisetas');
    expect(await screen.findByRole('heading', { level: 2, name: 'Camisetas' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2, name: 'Todo' })).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Categorías' })).toBeInTheDocument();
  });

  // Columnas fluidas (24/11/2026): cuatro prendas por fila con los márgenes y el hueco del SVG CATÁLOGO (86, 76 y 76 px);
  // las tarjetas crecen hasta llenar el ancho en vez de dejar crecer el hueco.
  it('desde lg la grilla tiene cuatro columnas fluidas con los márgenes y el hueco del wireframe', async () => {
    renderCatalog();
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    const grid = cards()[0].closest('ul');
    expect(grid).toHaveClass('lg:grid-cols-4', 'lg:gap-x-[76px]', 'lg:ml-[86px]', 'lg:mr-[76px]');
    expect(grid.className).not.toMatch(/wf-cx|justify-between|repeat\(4/);
    expect(screen.getByRole('img', { name: cards()[0].querySelector('img').alt })).toHaveAttribute(
      'sizes',
      expect.stringMatching(/^\(min-width: 1024px\) 25vw,/),
    );
  });

  // SVG Catálogo móvil (lienzo de 892 px): tarjetas de 352 × 563 desde x 56 hasta 53 px del borde, huecos de 79 y 67 px,
  // trazo de 3 px, foto de 385 px por fuera y título en dos líneas; desde lg, una línea cortada con puntos suspensivos.
  it('bajo lg la grilla y las tarjetas guardan las medidas del wireframe móvil', async () => {
    renderCatalog();
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    const card = cards()[0];
    const grid = card.closest('ul');
    expect(grid).toHaveClass('grid-cols-2', 'ml-[56px]', 'mr-[53px]', 'gap-x-[79px]', 'gap-y-[67px]', 'lg:gap-y-[75px]');
    expect(grid.className).not.toMatch(/(^|\s)sm:/);
    const [photo, body] = [card.querySelector('a'), card.lastElementChild];
    expect(photo).toHaveClass('max-lg:in-[.mobile-canvas]:border-3', 'border-2', 'max-lg:in-[.mobile-canvas]:aspect-[352/385]', 'aspect-[263/287]');
    expect(body).toHaveClass('max-lg:in-[.mobile-canvas]:h-[178px]', 'h-[111px]', 'max-lg:in-[.mobile-canvas]:border-3', 'border-2');
    expect(within(card).getByRole('heading', { level: 3 })).toHaveClass('max-lg:in-[.mobile-canvas]:line-clamp-2', 'max-lg:in-[.mobile-canvas]:whitespace-normal', 'truncate');
  });

  // El SVG móvil dibuja el título a 22 px en renglones de 29 y estira el carrito de escritorio a 39,4 × 36,7.
  it('bajo lg el título y el carrito de la tarjeta tienen el tamaño del wireframe móvil', async () => {
    renderCatalog();
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    const card = cards()[0];
    expect(within(card).getByRole('heading', { level: 3 })).toHaveClass('max-lg:in-[.mobile-canvas]:text-[22px]', 'max-lg:in-[.mobile-canvas]:leading-[29px]');
    expect(within(card).getByRole('button').querySelector('[aria-hidden]')).toHaveClass('max-lg:in-[.mobile-canvas]:w-[39.4px]', 'aspect-[28.96/25.13]', 'max-lg:in-[.mobile-canvas]:scale-y-[1.073]');
  });

  // Con solo aspect-ratio el ícono de escritorio medía 16,81 px de alto en vez de 16,83 a escala 0,67 y se corría el trazo.
  it('desde lg el ícono del carrito conserva su alto fijo de escritorio', async () => {
    renderCatalog();
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    expect(within(cards()[0]).getByRole('button').querySelector('[aria-hidden]')).toHaveClass('w-[28.96px]', 'lg:h-[25.13px]');
  });

  // Carrito (64 px del lienzo) y «Filtrar» (65 px de alto) miden menos de 30 px reales a 390. El área del carrito va en
  // un span propio porque la máscara del ícono recortaría la del pseudo-elemento.
  it('el carrito y «Filtrar» llevan el área táctil de 44 px reales', async () => {
    renderCatalog();
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    const cartTarget = within(cards()[0]).getByRole('button').firstElementChild;
    expect(cartTarget).toHaveClass('tap-area');
    expect(cartTarget).not.toHaveAttribute('style');
    expect(screen.getByRole('button', { name: 'Filtrar' })).toHaveClass('tap-area');
  });

  // El título mide una o dos líneas de 13 px reales a 390: su enlace se estira sobre el cuerpo de la tarjeta (78 px), y el
  // carrito, que va después en el DOM, queda por encima.
  it('el enlace del título cubre el cuerpo de la tarjeta para tener un área táctil de 44 px reales', async () => {
    renderCatalog();
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    const titleLink = within(within(cards()[0]).getByRole('heading', { level: 3 })).getByRole('link');
    expect(titleLink).toHaveClass('after:absolute', 'after:inset-0');
  });

  it('bajo lg banner, filtros y prendas se dibujan sobre el lienzo de 892 px del wireframe móvil (cambio 43)', async () => {
    renderCatalog();
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    const canvas = cards()[0].closest('.mobile-canvas');
    expect(canvas).not.toBeNull();
    expect(canvas).toContainElement(screen.getByRole('heading', { level: 1 }));
    expect(canvas).toContainElement(screen.getByRole('combobox', { name: 'Categorías' }));
  });

  // «Todo» y Categorías empiezan sobre la primera columna (x 90 y 88 del SVG); los estilos siguen al selector a 55 px, a
  // 28 px entre sí. Cada píldora mide 165×40 en el wireframe: no se estira para llenar la fila.
  it('desde lg las píldoras siguen al selector con el ancho fijo del wireframe', async () => {
    renderCatalog();
    const styles = await screen.findByRole('group', { name: 'Estilos' });
    const allTitle = screen.getByRole('heading', { level: 2, name: 'Todo' });
    const selectBox = screen.getByRole('combobox', { name: 'Categorías' }).parentElement;
    expect(allTitle).toHaveClass('lg:ml-[90px]');
    expect(styles.parentElement).toHaveClass('lg:pl-[88px]', 'lg:gap-x-[55px]');
    expect(styles.parentElement).toHaveClass('lg:pr-[60px]');
    expect(styles).toHaveClass('lg:gap-x-[28px]');
    within(styles)
      .getAllByRole('button')
      .forEach((chip) => {
        expect(chip).toHaveClass('w-[165px]', 'shrink-0', 'rounded-[19px]', 'text-2xl');
        expect(chip.className).not.toMatch(/flex-1|min-w-/);
      });
    expect(styles.className).not.toMatch(/justify-between|ml-\[calc/);
    [allTitle, selectBox, styles].forEach((element) => expect(element.className).not.toMatch(/wf-cx|lg:w-\[calc/));
  });

  // Wireframe Catálogo: la píldora elegida va rellena de negro con el texto blanco en negrita.
  it('la píldora del estilo elegido va en negrita y las demás no', async () => {
    renderCatalog('/catalogo?estilo=vintage');
    const styles = await screen.findByRole('group', { name: 'Estilos' });
    const selected = within(styles).getByRole('button', { name: 'Vintage', pressed: true });
    expect(selected).toHaveClass('bg-ink', 'text-paper', 'font-bold');
    within(styles)
      .getAllByRole('button', { pressed: false })
      .forEach((chip) => expect(chip.className).not.toMatch(/font-bold/));
  });

  // RF-16 permite crear estilos: desde el sexto, una fila sin salto desborda la página a 1024 px.
  it('la fila de estilos pasa a otra línea en todos los anchos', async () => {
    renderCatalog();
    const styles = await screen.findByRole('group', { name: 'Estilos' });
    expect(styles).toHaveClass('flex-wrap');
    expect(styles.className).not.toMatch(/nowrap/);
  });

  // La píldora dibuja los 40 px del wireframe; el pseudo-elemento la desborda 4 px arriba y abajo para dar 48 de área táctil.
  it('cada píldora de estilo amplía su área táctil sin cambiar el dibujo', async () => {
    renderCatalog();
    const styles = await screen.findByRole('group', { name: 'Estilos' });
    within(styles)
      .getAllByRole('button')
      .forEach((chip) => expect(chip).toHaveClass('h-[40px]', 'before:absolute', 'before:-inset-y-[4px]'));
  });

  // RF-16 deja crear estilos de hasta 100 caracteres: en 165 px el nombre largo se corta con puntos suspensivos dentro
  // del borde, sin overflow-hidden en el botón para no recortar el área táctil del pseudo-elemento.
  it('un nombre de estilo largo se corta dentro de la píldora y conserva el nombre completo', async () => {
    const longName = 'Streetwear Premium de temporada';
    db.styles.push({ _id: 'sty-largo', nombre: longName, slug: 'largo', activo: true });
    renderCatalog();
    const styles = await screen.findByRole('group', { name: 'Estilos' });
    const chip = await within(styles).findByRole('button', { name: longName });
    expect(chip).toHaveAttribute('title', longName);
    expect(chip.className).not.toMatch(/overflow-hidden/);
    expect(within(chip).getByText(longName)).toHaveClass('truncate');
  });

  // Wireframe Catálogo móvil: sin «Todo» visible ni píldoras; Categorías y «Filtrar» comparten la fila.
  it('bajo lg cambia el título «Todo» y las píldoras por la caja «Filtrar»', async () => {
    renderCatalog();
    const styles = await screen.findByRole('group', { name: 'Estilos' });
    expect(screen.getByRole('heading', { level: 2, name: 'Todo' })).toHaveClass('max-lg:sr-only');
    expect(styles).toHaveClass('max-lg:hidden');
    const filter = screen.getByRole('button', { name: 'Filtrar' });
    expect(filter).toHaveAttribute('aria-expanded', 'false');
    expect(filter.parentElement).toHaveClass('lg:hidden');
  });

  it('«Filtrar» abre las casillas de estilo y «Aplicar» filtra y cierra (RF-01, wireframe Filtrar estilos móvil)', async () => {
    const user = userEvent.setup();
    renderCatalog();
    await user.click(await screen.findByRole('button', { name: 'Filtrar' }));
    expect(screen.getByRole('button', { name: 'Filtrar' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('checkbox', { name: 'Todo' })).toBeChecked();
    const [activeStyles, inactiveStyles] = [db.styles.filter((style) => style.activo), db.styles.filter((style) => !style.activo)];
    activeStyles.forEach((style) => expect(screen.getByRole('checkbox', { name: style.nombre })).not.toBeChecked());
    // Cambio 50: Y2K quedó inactivo en el seed y no aparece en el sitio público.
    expect(inactiveStyles.map((style) => style.slug)).toContain('y2k');
    inactiveStyles.forEach((style) => expect(screen.queryByRole('checkbox', { name: style.nombre })).not.toBeInTheDocument());
    await user.click(screen.getByRole('checkbox', { name: 'Vintage' }));
    expect(screen.getByRole('checkbox', { name: 'Todo' })).not.toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Aplicar' }));
    expect(screen.queryByRole('checkbox', { name: 'Vintage' })).not.toBeInTheDocument();
    const expected = db.products.filter((product) => product.estilo === 'vintage' && listed(product)).length;
    await waitFor(() => expect(cards()).toHaveLength(expected));
  });

  // SVG Catálogo móvil: «Filtrar» sube 2 px sobre el centro de la caja y el triángulo mide 28,58 × 15,75 a 20,3 px del
  // borde de arriba y 12,2 del derecho.
  it('bajo lg «Filtrar» y su triángulo quedan donde los dibuja el wireframe móvil', async () => {
    renderCatalog();
    const filter = await screen.findByRole('button', { name: 'Filtrar' });
    expect(filter).toHaveClass('pb-[4px]');
    expect(filter.querySelector('[aria-hidden]')).toHaveClass('top-[20.3px]', 'right-[12.2px]', 'h-[15.75px]', 'w-[28.58px]');
  });

  // El PNG Filtrar estilos dibuja «Aplicar» y «Quitar» con esquinas rectas: le gana al radio común de los botones.
  it('en «Filtrar», «Aplicar» y «Quitar» tienen esquinas rectas como el wireframe', async () => {
    const user = userEvent.setup();
    renderCatalog();
    await user.click(await screen.findByRole('button', { name: 'Filtrar' }));
    ['Aplicar', 'Quitar'].forEach((name) => expect(screen.getByRole('button', { name })).toHaveClass('max-lg:rounded-none!'));
  });

  it('en «Filtrar», «Todo» desmarca los estilos y «Quitar» borra el filtro aplicado', async () => {
    const user = userEvent.setup();
    renderCatalog('/catalogo?estilo=vintage');
    await user.click(await screen.findByRole('button', { name: 'Filtrar' }));
    expect(screen.getByRole('checkbox', { name: 'Vintage' })).toBeChecked();
    await user.click(screen.getByRole('checkbox', { name: 'Todo' }));
    expect(screen.getByRole('checkbox', { name: 'Vintage' })).not.toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Quitar' }));
    expect(screen.queryByRole('checkbox', { name: 'Todo' })).not.toBeInTheDocument();
    await waitFor(() => expect(cards()).toHaveLength(db.products.filter(listed).length));
  });

  it('Escape cierra «Filtrar» sin aplicar y devuelve el foco a la caja', async () => {
    const user = userEvent.setup();
    renderCatalog();
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    const filter = screen.getByRole('button', { name: 'Filtrar' });
    await user.click(filter);
    await user.click(screen.getByRole('checkbox', { name: 'Vintage' }));
    await user.keyboard('{Escape}');
    expect(filter).toHaveAttribute('aria-expanded', 'false');
    expect(filter).toHaveFocus();
    expect(cards()).toHaveLength(db.products.filter(listed).length);
  });

  it('filtra por estilo con los chips sin recargar (RF-01)', async () => {
    const user = userEvent.setup();
    renderCatalog();
    const chip = await screen.findByRole('button', { name: 'Vintage' });
    await user.click(chip);
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    const expected = db.products.filter((product) => product.estilo === 'vintage' && listed(product)).length;
    await waitFor(() => expect(cards()).toHaveLength(expected));
  });

  // Cambio 50: /catalogo?estilo=y2k es la URL que generaba el chip retirado. Sin píldora, ese filtro no se podría ver ni
  // quitar (cambio 7): se descarta de la URL y el catálogo queda en «Todo».
  it('descarta de la URL el estilo que ya no tiene píldora y muestra todo el catálogo', async () => {
    const user = userEvent.setup();
    const { router } = renderCatalog('/catalogo?estilo=y2k&q=');
    const styles = await screen.findByRole('group', { name: 'Estilos' });
    await waitFor(() => expect(cards()).toHaveLength(db.products.filter(listed).length));
    expect(within(styles).queryByRole('button', { pressed: true })).not.toBeInTheDocument();
    expect(router.state.location.search).not.toContain('estilo');

    await user.click(within(styles).getByRole('button', { name: 'Vintage' }));
    expect(router.state.location.search).toContain('estilo=vintage');
    const expected = db.products.filter((product) => product.estilo === 'vintage' && listed(product)).length;
    await waitFor(() => expect(cards()).toHaveLength(expected));
  });

  it('conserva los estilos con píldora al descartar el que no la tiene, sin sumar una entrada al historial', async () => {
    const { router } = renderCatalog('/catalogo?estilo=y2k,vintage');
    const styles = await screen.findByRole('group', { name: 'Estilos' });
    await waitFor(() => expect(router.state.location.search).toBe('?estilo=vintage'));
    expect(within(styles).getByRole('button', { name: 'Vintage' })).toHaveAttribute('aria-pressed', 'true');
    expect(router.state.historyAction).toBe('REPLACE');
  });

  it('filtra por categoría con la caja de despliegue del wireframe, sin el menú nativo (RF-02)', async () => {
    const user = userEvent.setup();
    const { container } = renderCatalog();
    const type = db.types[0];
    await user.click(await screen.findByRole('combobox', { name: 'Categorías' }));
    await user.click(await screen.findByRole('option', { name: type.nombre }));
    expect(container.querySelector('select')).toBeNull();
    const expected = db.products.filter((product) => product.tipo === type.slug && listed(product)).length;
    await waitFor(() => expect(cards()).toHaveLength(expected));
    expect(screen.getByRole('combobox', { name: 'Categorías' })).toHaveTextContent(type.nombre);
  });

  // Pedido del 03/12/2026: en la lista la opción sin filtro dice «Todo»; cerrado, el selector sigue rotulado «Categorías».
  it('la opción «Todo» quita el filtro de tipo y el selector vuelve a decir «Categorías» (RF-02)', async () => {
    const user = userEvent.setup();
    renderCatalog(`/catalogo?tipo=${db.types[0].slug}`);
    await user.click(await screen.findByRole('combobox', { name: 'Categorías' }));
    expect(screen.queryByRole('option', { name: 'Categorías' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('option', { name: 'Todo' }));
    await waitFor(() => expect(cards()).toHaveLength(db.products.filter(listed).length));
    expect(screen.getByRole('combobox', { name: 'Categorías' })).toHaveTextContent('Categorías');
  });

  it('busca por el texto que llega desde la barra superior (RF-03)', async () => {
    renderCatalog('/catalogo?q=nike');
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    cards().forEach((card) => expect(card.textContent.toLowerCase()).toContain('nike'));
  });

  it('avisa cuando ningún resultado cumple los filtros', async () => {
    db.products.filter((product) => product.estilo === 'vintage').forEach((product) => Object.assign(product, { estado_stock: 'vendida' }));
    renderCatalog('/catalogo?estilo=vintage');
    expect(await screen.findByText(/no encontramos prendas con estos filtros/i)).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Vintage', pressed: true })).toBeInTheDocument();
  });

  it('sin resultados por la búsqueda, el aviso la nombra y manda al buscador, no a las categorías (RF-03)', async () => {
    renderCatalog('/catalogo?q=zzzz&tipo=camisetas');
    const notice = await screen.findByText(/no encontramos prendas/i);
    expect(notice).toHaveTextContent('«zzzz»');
    expect(notice).toHaveTextContent(/buscador/i);
    expect(notice).not.toHaveTextContent(/categoría/i);
  });

  it('avisa en una línea si la API falla, sin botones que el wireframe no tiene', async () => {
    server.use(http.get('*/api/productos', () => HttpResponse.json({ error: { codigo: 'X', mensaje: 'caído' } }, { status: 503 })));
    renderCatalog();
    expect(await screen.findByRole('alert')).toHaveTextContent(/no pudimos cargar las prendas/i);
    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument();
  });

  it('carga la página siguiente al llegar al final de la grilla, sin botón «Ver más» (RF-05)', async () => {
    restockEveryGarment();
    renderCatalog();
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    expect(cards().length).toBeLessThan(db.products.length);
    expect(screen.queryByRole('button', { name: /ver más/i })).not.toBeInTheDocument();
    await waitFor(() => {
      scrollToGridEnd();
      expect(cards()).toHaveLength(db.products.length);
    });
  });

  it('el error de la página siguiente desaparece al cambiar los filtros (RF-05)', async () => {
    const user = userEvent.setup();
    restockEveryGarment();
    renderCatalog();
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    server.use(failingNextPages());
    scrollToGridEnd();
    expect(await screen.findByText(/no pudimos cargar más prendas/i)).toBeInTheDocument();
    server.resetHandlers();

    await user.click(screen.getByRole('button', { name: 'Vintage' }));
    await waitFor(() => expect(screen.queryByText(/no pudimos cargar más prendas/i)).not.toBeInTheDocument());
  });

  it('registra view_item_list con las prendas mostradas: en GA4 como items de la lista del catálogo (RF-25)', async () => {
    acceptGa4();
    renderCatalog();
    await waitFor(() => expect(db.events.some((event) => event.tipo === 'view_item_list')).toBe(true));
    const event = gaEvent('view_item_list');
    expect(event.item_list_name).toBe('catalogo');
    expect(event.items).toHaveLength(db.products.filter(listed).length);
  });

  it('para buscadores la canónica es /catalogo aunque la URL lleve filtros, con el título y la foto del banner', async () => {
    renderCatalog('/catalogo?estilo=vintage&q=polera');
    const { catalogo: banner, seo } = db.site.bloques;

    await waitFor(() => expect(canonicalUrl()).toBe(`${env.siteUrl}/catalogo`));
    expect(document.title).toBe(`${banner.titulo} | ${seo.titulo}`);
    expect(metaContent('property="og:image:alt"')).toBe(banner.texto_alternativo);
    expect(jsonLdOfType('BreadcrumbList').itemListElement.map((crumb) => crumb.item)).toEqual([`${env.siteUrl}/`, `${env.siteUrl}/catalogo`]);
  });
});
