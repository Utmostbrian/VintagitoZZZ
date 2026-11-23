import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { db } from '@/mocks/db';
import CollectionPage from './CollectionPage';
import { renderCatalogRoute } from './testing';

const renderCollection = (slug) =>
  renderCatalogRoute({ path: 'colecciones/:slug', element: <CollectionPage />, url: `/colecciones/${slug}` });

describe('CollectionPage (P-02 por estilo)', () => {
  it('muestra el banner «Colección <Estilo>» y solo prendas de ese estilo (RF-01)', async () => {
    renderCollection('deportivos');
    const style = db.styles.find((item) => item.slug === 'deportivos');
    expect(await screen.findByRole('heading', { level: 1, name: `Colección ${style.nombre}` })).toBeInTheDocument();
    const expected = db.products.filter((product) => product.estilo === 'deportivos' && product.estado_stock !== 'vendida').length;
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(expected));
  });

  it('no tiene filtros propios: los wireframes de colección solo muestran banner y prendas', async () => {
    renderCollection('vintage');
    await waitFor(() => expect(screen.getAllByRole('article').length).toBeGreaterThan(0));
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /filtros/i })).not.toBeInTheDocument();
  });

  it('un estilo que no existe muestra la 404 (excepción del cambio 7)', async () => {
    const { router } = renderCollection('no-existe');
    expect(await screen.findByRole('heading', { name: 'Página no encontrada' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/colecciones/no-existe');
  });
});
