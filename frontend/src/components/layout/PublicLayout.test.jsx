import { act, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, useParams } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CartProvider } from '@/context/CartContext';
import { NotFound } from './NotFound';
import { PublicLayout } from './PublicLayout';

function CollectionTitle() {
  return <h1>{useParams().slug}</h1>;
}

function renderLayout(url = '/') {
  const router = createMemoryRouter(
    [
      {
        path: '/',
        element: <PublicLayout />,
        children: [
          { index: true, element: <h1>Inicio</h1> },
          { path: 'colecciones/:slug', element: <CollectionTitle /> },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
    { initialEntries: [url] },
  );
  render(
    <CartProvider>
      <RouterProvider router={router} />
    </CartProvider>,
  );
  return router;
}

afterEach(() => {
  vi.restoreAllMocks();
  delete document.documentElement.dataset.livePreview;
});

describe('PublicLayout', () => {
  it('de una colección a otra la página entra de nuevo con el fundido; abrir una prenda no la vuelve a montar', async () => {
    const router = renderLayout('/colecciones/streetwear');
    const main = screen.getByRole('main');
    expect(main).toHaveClass('[&>*]:animate-fade-in');
    const firstPage = await screen.findByRole('heading', { name: 'streetwear' });

    await act(() => router.navigate('/colecciones/streetwear?prenda=1'));
    expect(screen.getByRole('heading', { name: 'streetwear' })).toBe(firstPage);

    await act(() => router.navigate('/colecciones/deportivos'));
    const secondPage = screen.getByRole('heading', { name: 'deportivos' });
    expect(secondPage).not.toBe(firstPage);
    expect(secondPage.parentElement).toBe(main);
  });

  it('dentro de la vista en vivo del panel marca la página para ocultar su barra nativa', () => {
    vi.spyOn(window, 'top', 'get').mockReturnValue({});
    renderLayout();

    expect(document.documentElement).toHaveAttribute('data-live-preview');
  });

  it('abierta directamente conserva la barra nativa del navegador', () => {
    renderLayout();

    expect(document.documentElement).not.toHaveAttribute('data-live-preview');
  });

  it('al salir de la 404 vuelven la barra y el pie', async () => {
    const router = renderLayout('/no-existe');
    expect(await screen.findByRole('heading', { name: 'ERROR 404' })).toBeInTheDocument();
    expect(screen.queryByRole('banner')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Saltar al contenido' })).not.toBeInTheDocument();

    await act(() => router.navigate('/'));

    expect(await screen.findByRole('heading', { name: 'Inicio' })).toBeInTheDocument();
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Saltar al contenido' })).toBeInTheDocument();
  });
});
