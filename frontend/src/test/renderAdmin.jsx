import { render } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { ToastProvider } from '@/components/ui/Toast';
import { AuthProvider } from '@/context/AuthContext';
import AdminRoutes from '@/features/admin/AdminRoutes';
import { CurrentLocation } from './CurrentLocation';

/** Monta el panel como lo hace App.jsx, en memoria y en la ruta indicada. */
export function renderAdmin(path, { state } = {}) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: path, state }]}>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/admin/*" element={<AdminRoutes />} />
          </Routes>
          <CurrentLocation />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

/** La sesión del mock vive en el módulo de handlers: se cierra entre pruebas. */
export const endMockSession = () => fetch('http://localhost/api/auth/logout', { method: 'POST' });
