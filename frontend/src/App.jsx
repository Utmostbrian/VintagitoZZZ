import { lazy, Suspense } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { NotFound } from '@/components/layout/NotFound';
import { ErrorScreen } from '@/components/layout/ErrorScreen';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { AuthProvider } from '@/context/AuthContext';
import { CartProvider } from '@/context/CartContext';

// El panel se descarga en un bloque aparte (TRD §2): el comprador nunca baja su código.
const AdminRoutes = lazy(() => import('@/features/admin/AdminRoutes'));
const LandingPage = lazy(() => import('@/features/landing/LandingPage'));
const AboutPage = lazy(() => import('@/features/landing/AboutPage'));
const CatalogPage = lazy(() => import('@/features/catalog/CatalogPage'));
const CollectionPage = lazy(() => import('@/features/catalog/CollectionPage'));
const CartPage = lazy(() => import('@/features/checkout/CartPage'));
const ProductPermalink = lazy(() => import('@/features/catalog/ProductPermalink'));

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
      { path: 'catalogo/:slug/:collectionSlug?', element: withSuspense(<CollectionPage />) },
      { path: 'colecciones/:slug', element: withSuspense(<CollectionPage />) },
      { path: 'prenda/:id', element: withSuspense(<ProductPermalink />) },
      { path: 'carrito', element: withSuspense(<CartPage />) },
      { path: 'error/:code', element: <ErrorScreen /> },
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
    <CartProvider>
      <RouterProvider router={router} />
    </CartProvider>
  );
}
