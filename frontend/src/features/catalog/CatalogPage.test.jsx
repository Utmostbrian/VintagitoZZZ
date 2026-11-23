import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { saveAnalyticsConsent } from '@/lib/analytics';
import { db } from '@/mocks/db';
import { server } from '@/mocks/server';
import CatalogPage from './CatalogPage';
import { renderCatalogRoute } from './testing';

const renderCatalog = (url = '/catalogo') => renderCatalogRoute({ path: 'catalogo', element: <CatalogPage />, url });
const cards = () => screen.queryAllByRole('article');
const resultCount = async () => Number((await screen.findByText(/^\d+ resultados?$/)).textContent.split(' ')[0]);
const listed = (product) => product.estado_stock !== 'vendida';

describe('CatalogPage (P-02)', () => {
  it('muestra el banner del sitio y tantas tarjetas como dice el conteo', async () => {
    renderCatalog();
    expect(await screen.findByRole('heading', { level: 1, name: db.site.bloques.catalogo.titulo })).toBeInTheDocument();
    expect(screen.getByText(db.site.bloques.catalogo.subtitulo)).toBeInTheDocument();
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    expect(cards()).toHaveLength(await resultCount());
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
    expect(await resultCount()).toBe(expected);
  });

  it('combina tipos y talla en el panel y quitar la etiqueta amplía el conteo (RF-02, CP-02)', async () => {
    const streetwearShirts = db.products.filter((product) => product.estilo === 'streetwear' && listed(product));
    streetwearShirts.forEach((product, index) => {
      product.talla_etiqueta = index % 2 ? 'L' : 'M';
    });
    const user = userEvent.setup();
    renderCatalog('/catalogo?estilo=streetwear');
    await user.click(await screen.findByRole('button', { name: /filtros/i }));
    const panel = await screen.findByRole('dialog', { name: 'Filtros' });
    await user.click(within(panel).getByRole('checkbox', { name: 'M' }));
    const withM = streetwearShirts.filter((product) => product.talla_etiqueta === 'M').length;
    await waitFor(() => expect(cards()).toHaveLength(withM));
    expect(within(panel).getByRole('button', { name: `Ver ${withM} resultados` })).toBeInTheDocument();
    await user.click(within(panel).getByRole('button', { name: `Ver ${withM} resultados` }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Quitar filtro Talla: M' }));
    await waitFor(() => expect(cards()).toHaveLength(streetwearShirts.length));
  });

  it('busca por texto y muestra la búsqueda como filtro quitable (RF-03)', async () => {
    renderCatalog('/catalogo?q=nike');
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    cards().forEach((card) => expect(card.textContent.toLowerCase()).toContain('nike'));
    expect(screen.getByRole('button', { name: 'Quitar filtro Búsqueda: nike' })).toBeInTheDocument();
  });

  it('avisa cuando ningún resultado cumple los filtros', async () => {
    renderCatalog('/catalogo?q=sin-coincidencias-posibles');
    expect(await screen.findByText(/no encontramos prendas/i)).toBeInTheDocument();
  });

  it('muestra el error y permite reintentar si la API falla', async () => {
    server.use(http.get('*/api/productos', () => HttpResponse.json({ error: { codigo: 'X', mensaje: 'caído' } }, { status: 503 })));
    const user = userEvent.setup();
    renderCatalog();
    expect(await screen.findByRole('alert')).toHaveTextContent(/no pudimos cargar/i);
    server.resetHandlers();
    await user.click(screen.getByRole('button', { name: 'Reintentar' }));
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
  });

  it('pagina por cursor con «Ver más prendas» y el archivo de vendidas (RF-05)', async () => {
    const user = userEvent.setup();
    renderCatalog('/catalogo?estado=disponible,reservada,vendida');
    const more = await screen.findByRole('button', { name: 'Ver más prendas' });
    const firstPage = cards().length;
    await user.click(more);
    await waitFor(() => expect(cards()).toHaveLength(db.products.length));
    expect(firstPage).toBeLessThan(db.products.length);
    expect(screen.queryByRole('button', { name: 'Ver más prendas' })).not.toBeInTheDocument();
  });

  it('confirmar el precio con Enter deja el foco en el campo del panel (RNF-03)', async () => {
    const user = userEvent.setup();
    renderCatalog();
    await user.click(await screen.findByRole('button', { name: /filtros/i }));
    const panel = await screen.findByRole('dialog', { name: 'Filtros' });
    await user.type(within(panel).getByLabelText('Desde'), '100{Enter}');
    expect(await screen.findByRole('button', { name: /Quitar filtro Precio desde/ })).toBeInTheDocument();
    expect(document.activeElement).toBe(within(panel).getByLabelText('Desde'));
    expect(within(panel).getByLabelText('Desde')).toHaveValue(100);

    await user.click(screen.getByRole('button', { name: /Quitar filtro Precio desde/ }));
    expect(within(panel).getByLabelText('Desde')).toHaveValue(null);
  });

  it('el error de «Ver más» desaparece al cambiar los filtros (RF-05)', async () => {
    const user = userEvent.setup();
    renderCatalog('/catalogo?estado=disponible,reservada,vendida&precio_min=31');
    const more = await screen.findByRole('button', { name: 'Ver más prendas' });
    server.use(
      http.get('*/api/productos', ({ request }) =>
        new URL(request.url).searchParams.get('cursor')
          ? HttpResponse.json({ error: { codigo: 'X', mensaje: 'caído' } }, { status: 503 })
          : undefined,
      ),
    );
    await user.click(more);
    expect(await screen.findByText(/no pudimos cargar más prendas/i)).toBeInTheDocument();
    server.resetHandlers();

    await user.click(screen.getByRole('button', { name: /Quitar filtro Precio desde/ }));
    expect(await screen.findByRole('button', { name: 'Ver más prendas' })).toBeInTheDocument();
    expect(screen.queryByText(/no pudimos cargar más prendas/i)).not.toBeInTheDocument();
  });

  it('registra view_item_list con las prendas mostradas (RF-25)', async () => {
    saveAnalyticsConsent(true);
    renderCatalog();
    await waitFor(() => expect(db.events.some((event) => event.tipo === 'view_item_list')).toBe(true));
    const event = db.events.find((item) => item.tipo === 'view_item_list');
    expect(event.product_ids).toHaveLength(db.products.filter(listed).length);
  });
});
