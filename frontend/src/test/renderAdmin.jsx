import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { AuthProvider } from '@/context/AuthContext';
import AdminRoutes from '@/features/admin/AdminRoutes';
import { CurrentLocation } from './CurrentLocation';

/** Monta el panel como lo hace App.jsx, con un router de datos en memoria y en la ruta indicada. */
export function renderAdmin(path, { state } = {}) {
  const router = createMemoryRouter(
    [
      {
        path: '/admin/*',
        element: (
          <AuthProvider>
            <AdminRoutes />
            <CurrentLocation />
          </AuthProvider>
        ),
      },
    ],
    { initialEntries: [{ pathname: path, state }] },
  );
  return render(<RouterProvider router={router} />);
}

/** La sesión del mock vive en el módulo de handlers: se cierra entre pruebas. */
export const endMockSession = () => fetch('http://localhost/api/auth/logout', { method: 'POST' });
