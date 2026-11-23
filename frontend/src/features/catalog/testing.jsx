import { render } from '@testing-library/react';
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router';
import { ToastProvider } from '@/components/ui/Toast';
import { CartProvider } from '@/context/CartContext';
import { SiteProvider } from '@/context/SiteContext';
import { ProductModal } from './ProductModal';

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
        children: [{ path, element }],
      },
    ],
    { initialEntries: [url] },
  );
  const view = render(
    <ToastProvider>
      <CartProvider>
        <RouterProvider router={router} />
      </CartProvider>
    </ToastProvider>,
  );
  return { ...view, router };
}
