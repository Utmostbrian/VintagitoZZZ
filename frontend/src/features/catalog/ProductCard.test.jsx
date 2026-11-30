import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { db } from '@/mocks/db';
import { acceptGa4, gaEvent, resetGa4 } from '@/test/ga4';
import { ProductCard } from './ProductCard';
import { renderCatalogRoute } from './testing';

describe('ProductCard', () => {
  afterEach(resetGa4);

  const renderCard = (product) =>
    renderCatalogRoute({
      path: '/catalogo',
      element: <ProductCard product={product} listName="catalogo" position={3} />,
      url: '/catalogo',
    });
  const publishedProduct = () => db.products.find((item) => item.estado_publicacion === 'publicada');
  const expectSelectItem = (product) =>
    expect(gaEvent('select_item')).toMatchObject({
      item_list_name: 'catalogo',
      items: [{ item_id: product.sku, item_name: product.titulo, item_list_name: 'catalogo', index: 3 }],
    });

  it('al abrir la prenda desde el título registra select_item con la prenda, la lista y su posición (RF-25)', async () => {
    const user = userEvent.setup();
    const product = publishedProduct();
    acceptGa4();
    renderCard(product);

    await user.click(within(screen.getByRole('heading', { name: product.titulo })).getByRole('link'));

    expectSelectItem(product);
    await waitFor(() => expect(db.events).toContainEqual(expect.objectContaining({ tipo: 'select_item', product_id: product._id })));
  });

  it('al abrir la prenda desde la foto registra select_item con la prenda, la lista y su posición (RF-25)', async () => {
    const user = userEvent.setup();
    const product = publishedProduct();
    acceptGa4();
    renderCard(product);

    await user.click(screen.getByRole('img', { name: product.titulo }).closest('a'));

    expectSelectItem(product);
  });
});
