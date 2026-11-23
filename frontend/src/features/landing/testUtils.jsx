import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { ToastProvider } from '@/components/ui/Toast';
import { CartProvider } from '@/context/CartContext';
import { SiteProvider } from '@/context/SiteContext';

/** Monta una pantalla pública con los mismos proveedores que App y PublicLayout. */
export function renderPublicPage(element, path = '/') {
  const router = createMemoryRouter([{ path: '*', element: <SiteProvider>{element}</SiteProvider> }], {
    initialEntries: [path],
  });
  return render(
    <ToastProvider>
      <CartProvider>
        <RouterProvider router={router} />
      </CartProvider>
    </ToastProvider>,
  );
}
