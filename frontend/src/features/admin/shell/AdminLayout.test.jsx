import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { env } from '@/lib/env';
import { db } from '@/mocks/db';
import { endMockSession, renderAdmin } from '@/test/renderAdmin';

const admin = () => db.users.find((user) => user.rol === 'admin');

beforeEach(() =>
  fetch('http://localhost/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: admin().email, password: env.mockAdminPassword }),
  }),
);
afterEach(endMockSession);

// jsdom no calcula cajas (la medida a 1024, 1440 y 1920 px va en el PR): desde lg el contenido no se estira con la
// ventana; cada sección es una columna con el ancho de su SVG y el centro en la misma fracción del lienzo.
describe('Columna de cada sección del panel desde lg', () => {
  it.each([
    ['/admin', 'lg:wf-column-834.5/1103'],
    ['/admin/mi-pagina', 'lg:wf-column-832/1152'],
    ['/admin/chat-ia', 'lg:wf-column-836/1152'],
    ['/admin/inventario', 'lg:wf-column-832/1152'],
    ['/admin/finanzas', 'lg:wf-column-832/1152'],
    ['/admin/redes-sociales', 'lg:wf-column-832/1152'],
  ])('%s usa %s sin margen lateral del contenido', async (path, column) => {
    renderAdmin(path);
    const main = await screen.findByRole('main');
    await waitFor(() => expect(main.firstElementChild).toHaveClass(column));
    expect(main).toHaveClass('lg:px-0');
  });
});
