import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CartProvider } from '@/context/CartContext';
import { PublicLayout } from './PublicLayout';

function renderLayout() {
  const router = createMemoryRouter([{ path: '/', element: <PublicLayout />, children: [{ index: true, element: <h1>Inicio</h1> }] }]);
  render(
    <CartProvider>
      <RouterProvider router={router} />
    </CartProvider>,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  delete document.documentElement.dataset.livePreview;
});

describe('PublicLayout', () => {
  it('dentro de la vista en vivo del panel marca la página para ocultar su barra nativa', () => {
    vi.spyOn(window, 'top', 'get').mockReturnValue({});
    renderLayout();

    expect(document.documentElement).toHaveAttribute('data-live-preview');
  });

  it('abierta directamente conserva la barra nativa del navegador', () => {
    renderLayout();

    expect(document.documentElement).not.toHaveAttribute('data-live-preview');
  });
});
