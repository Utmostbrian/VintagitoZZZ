import { act, render } from '@testing-library/react';
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router';
import { CartProvider } from '@/context/CartContext';
import { SiteProvider } from '@/context/SiteContext';
import { ProductModal } from './ProductModal';

// jsdom no trae IntersectionObserver: este doble deja que el test decida cuándo la grilla llega al final.
const observers = new Set();

class TestIntersectionObserver {
  constructor(callback) {
    this.callback = callback;
  }

  observe(target) {
    this.target = target;
    observers.add(this);
  }

  unobserve() {
    observers.delete(this);
  }

  disconnect() {
    observers.delete(this);
  }
}

globalThis.IntersectionObserver ??= TestIntersectionObserver;

/** Simula que el comprador llegó con el scroll al final de la grilla. */
export function scrollToGridEnd() {
  act(() => {
    [...observers].forEach((observer) => observer.callback([{ isIntersecting: true, target: observer.target }], observer));
  });
}

/** Monta una pantalla del catálogo con los mismos proveedores que PublicLayout y el mock MSW. */
export function renderCatalogRoute({ path, element, url }) {
  const router = createMemoryRouter(
    [
      {
        element: (
          <SiteProvider>
            <Outlet />
            <ProductModal />
          </SiteProvider>
        ),
        // La portada se monta como índice; las demás pantallas dejan «Inicio» como destino de las redirecciones.
        children: path === '/' ? [{ index: true, element }] : [{ index: true, element: <h1>Inicio</h1> }, { path, element }],
      },
    ],
    { initialEntries: [url] },
  );
  const view = render(
    <CartProvider>
      <RouterProvider router={router} />
    </CartProvider>,
  );
  return { ...view, router };
}
