import { lazy, Suspense } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { NotFound } from '@/components/layout/NotFound';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { ToastProvider } from '@/components/ui/Toast';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';

// El panel se descarga en un bloque aparte (TRD §2): el comprador nunca baja su código.
const AdminRoutes = lazy(() => import('@/features/admin/AdminRoutes'));
const LandingPage = lazy(() => import('@/features/landing/LandingPage'));
const AboutPage = lazy(() => import('@/features/landing/AboutPage'));
const CatalogPage = lazy(() => import('@/features/catalog/CatalogPage'));
const CollectionsPage = lazy(() => import('@/features/catalog/CollectionsPage'));
const CollectionPage = lazy(() => import('@/features/catalog/CollectionPage'));
const CartPage = lazy(() => import('@/features/checkout/CartPage'));
const UiKitPage = lazy(() => import('@/features/dev/UiKitPage'));

const withSuspense = (element) => (
  <Suspense fallback={<p role="status" className="p-8 text-center">Cargando…</p>}>{element}</Suspense>
);

const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { index: true, element: withSuspense(<LandingPage />) },
      { path: 'nosotros', element: withSuspense(<AboutPage />) },
      { path: 'catalogo', element: withSuspense(<CatalogPage />) },
      { path: 'colecciones', element: withSuspense(<CollectionsPage />) },
      { path: 'colecciones/:slug', element: withSuspense(<CollectionPage />) },
      { path: 'carrito', element: withSuspense(<CartPage />) },
      { path: 'dev/ui-kit', element: withSuspense(<UiKitPage />) },
      { path: '*', element: <NotFound /> },
    ],
  },
  {
    path: 'admin/*',
    element: withSuspense(
      <AuthProvider>
        <AdminRoutes />
      </AuthProvider>,
    ),
  },
]);

export function App() {
  return (
    <ToastProvider>
      <CartProvider>
        <RouterProvider router={router} />
      </CartProvider>
    </ToastProvider>
  );
}
