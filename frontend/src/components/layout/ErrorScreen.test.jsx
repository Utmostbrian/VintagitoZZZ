import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ErrorScreen } from './ErrorScreen';

const renderAt = (code) =>
  render(
    <MemoryRouter initialEntries={[`/error/${code}`]}>
      <Routes>
        <Route path="error/:code" element={<ErrorScreen />} />
      </Routes>
    </MemoryRouter>,
  );

describe('ErrorScreen', () => {
  it.each([
    ['400', 'ERROR 400', 'Solicitud incorrecta'],
    ['401', 'ERROR 401', 'No autorizado'],
    ['403', 'ERROR 403', 'Acceso denegado'],
    ['404', 'ERROR 404', '¡Ups!'],
    ['405', 'ERROR 405', 'Método no permitido'],
    ['409', 'ERROR 409', 'Conflicto'],
    ['422', 'ERROR 422', 'Datos inválidos'],
    ['429', 'ERROR 429', 'Demasiadas solicitudes'],
    ['500', 'ERROR 500', 'Error interno del servidor'],
    ['502', 'ERROR 502', 'Puerta de enlace incorrecta'],
    ['503', 'ERROR 503', 'Servicio no disponible'],
  ])('muestra el título y el encabezado del error %s', (code, title, headline) => {
    renderAt(code);
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByText(headline, { exact: false })).toBeInTheDocument();
  });

  it('muestra el botón Volver al inicio que lleva a la tienda', () => {
    renderAt('500');
    const back = screen.getByRole('link', { name: 'Volver al inicio' });
    expect(back).toHaveAttribute('href', '/');
    expect(back).toHaveClass('h-[60px]', 'w-[234px]', 'rounded-button');
  });

  it('el código desconocido cae en 404', () => {
    renderAt('999');
    expect(screen.getByRole('heading', { level: 1, name: 'ERROR 404' })).toBeInTheDocument();
  });
});
