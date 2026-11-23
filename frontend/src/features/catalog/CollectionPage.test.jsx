import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { db } from '@/mocks/db';
import CollectionPage from './CollectionPage';
import CollectionsPage from './CollectionsPage';
import { renderCatalogRoute } from './testing';

describe('CollectionPage (P-02 por estilo)', () => {
  it('muestra el banner «Colección <Estilo>» y solo prendas de ese estilo (RF-01)', async () => {
    renderCatalogRoute({ path: 'colecciones/:slug', element: <CollectionPage />, url: '/colecciones/deportivos' });
    const style = db.styles.find((item) => item.slug === 'deportivos');
    expect(await screen.findByRole('heading', { level: 1, name: `Colección ${style.nombre}` })).toBeInTheDocument();
    const expected = db.products.filter((product) => product.estilo === 'deportivos' && product.estado_stock !== 'vendida').length;
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(expected));
  });

  it('responde «no encontrada» para un estilo que no existe', async () => {
    renderCatalogRoute({ path: 'colecciones/:slug', element: <CollectionPage />, url: '/colecciones/no-existe' });
    expect(await screen.findByRole('heading', { name: 'Página no encontrada' })).toBeInTheDocument();
  });
});

describe('CollectionsPage', () => {
  it('enlaza cada estilo activo con su colección (RF-01)', async () => {
    renderCatalogRoute({ path: 'colecciones', element: <CollectionsPage />, url: '/colecciones' });
    for (const style of db.styles) {
      expect(await screen.findByRole('link', { name: new RegExp(style.nombre) })).toHaveAttribute('href', `/colecciones/${style.slug}`);
    }
  });
});
