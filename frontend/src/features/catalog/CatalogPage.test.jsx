import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { db } from '@/mocks/db';
import { server } from '@/mocks/server';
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
  it('muestra el banner del sitio y las prendas publicadas', async () => {
    renderCatalog();
    expect(await screen.findByRole('heading', { level: 1, name: db.site.bloques.catalogo.titulo })).toBeInTheDocument();
    expect(screen.getByText(db.site.bloques.catalogo.subtitulo)).toBeInTheDocument();
    await waitFor(() => expect(cards()).toHaveLength(db.products.filter(listed).length));
  });

  it('solo tiene los controles del wireframe: «Todo», Categorías y estilos, sin panel ni conteo (cambio 7)', async () => {
    renderCatalog();
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    expect(screen.getByRole('heading', { level: 2, name: 'Todo' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Categorías' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /filtros/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/\d+ resultados?/)).not.toBeInTheDocument();
  });

  // RF-16 permite crear estilos: desde el sexto, una fila sin salto desborda la página a 1024 px.
  it('la fila de estilos pasa a otra línea en todos los anchos', async () => {
    renderCatalog();
    const styles = await screen.findByRole('group', { name: 'Estilos' });
    expect(styles).toHaveClass('flex-wrap');
    expect(styles.className).not.toMatch(/nowrap/);
  });

  // jsdom no calcula cajas: la altura del área táctil se comprueba por su clase (mínimo de 44 px para toques).
  it('el desplegable de categorías conserva un área táctil de 44 px o más en todos los anchos', async () => {
    renderCatalog();
    const select = await screen.findByRole('combobox', { name: 'Categorías' });
    expect(select).toHaveClass('h-11', 'lg:h-12');
    expect(select.className).not.toMatch(/(^|[\s:])h-10(\s|$)/);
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

  it('filtra por categoría con la lista desplegable (RF-02)', async () => {
    const user = userEvent.setup();
    renderCatalog();
    const select = await screen.findByRole('combobox', { name: 'Categorías' });
    const type = db.types[0];
    await screen.findByRole('option', { name: type.nombre });
    await user.selectOptions(select, type.slug);
    const expected = db.products.filter((product) => product.tipo === type.slug && listed(product)).length;
    await waitFor(() => expect(cards()).toHaveLength(expected));
  });

  it('busca por el texto que llega desde la barra superior (RF-03)', async () => {
    renderCatalog('/catalogo?q=nike');
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    cards().forEach((card) => expect(card.textContent.toLowerCase()).toContain('nike'));
  });

  it('avisa cuando ningún resultado cumple los filtros', async () => {
    renderCatalog('/catalogo?estilo=estilo-sin-prendas');
    expect(await screen.findByText(/no encontramos prendas con estos filtros/i)).toBeInTheDocument();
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

  it('registra view_item_list con las prendas mostradas (RF-25)', async () => {
    renderCatalog();
    await waitFor(() => expect(db.events.some((event) => event.tipo === 'view_item_list')).toBe(true));
    const event = db.events.find((item) => item.tipo === 'view_item_list');
    expect(event.product_ids).toHaveLength(db.products.filter(listed).length);
  });
});
