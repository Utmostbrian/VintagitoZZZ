import { screen, waitFor, within } from '@testing-library/react';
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

// jsdom no calcula cajas (la medida a 1024, 1280, 1440, 1470 y 1920 px va en el PR). Desde lg cada sección ocupa
// todo el ancho a la derecha del menú lateral, con los márgenes que dejan sus bloques en el SVG de 1440 px.
describe('Cambio de sección del panel', () => {
  it('la sección nueva entra con un fundido, sin mover el layout', async () => {
    renderAdmin('/admin');
    expect(await screen.findByRole('main')).toHaveClass('[&>*]:animate-fade-in');
  });
});

describe('Menú lateral', () => {
  it('las secciones usan la letra de 14 px del SVG (Inventario mide 58 px en el wireframe)', async () => {
    renderAdmin('/admin');
    expect(await screen.findByRole('link', { name: 'Inventario' })).toHaveClass('text-[14px]');
  });

  it('desde lg cada sección sube su texto 2 px, a la línea del SVG, sin mover el ícono ni el recuadro', async () => {
    renderAdmin('/admin');
    const link = await screen.findByRole('link', { name: 'Inventario' });
    expect(within(link).getByText('Inventario')).toHaveClass('lg:-translate-y-0.5');
    expect(link).not.toHaveClass('lg:-translate-y-0.5');
  });
});

describe('Escala del panel', () => {
  it('el panel marca su raíz para escalar sobre el lienzo del wireframe (cambio 40)', async () => {
    renderAdmin('/admin');
    expect((await screen.findByRole('main')).closest('[data-admin-panel]')).not.toBeNull();
  });
});

describe('Márgenes de cada sección del panel desde lg', () => {
  it.each([
    ['/admin', ['lg:pr-[54px]', 'lg:pl-[59px]']],
    ['/admin/mi-pagina', ['lg:px-8']],
    ['/admin/chat-ia', ['lg:pr-7', 'lg:pl-9']],
    ['/admin/inventario', ['sm:px-8', 'lg:py-0']],
    ['/admin/finanzas', ['lg:px-8']],
    ['/admin/redes-sociales', ['lg:px-8']],
  ])('%s llena el ancho con los márgenes %j de su wireframe', async (path, insets) => {
    renderAdmin(path);
    const main = await screen.findByRole('main');
    await waitFor(() => expect(main.firstElementChild).toHaveClass(...insets));
    expect(main.firstElementChild.className).not.toMatch(/wf-column|max-w-/);
    expect(main).toHaveClass('lg:px-0');
  });
});

// En staging, /admin/pedidos sin sesión dejaba el root vacío: ninguna ruta del panel la atrapaba.
describe('Ruta inexistente del panel', () => {
  it('sin sesión lleva al login en vez de dejar la página en blanco', async () => {
    await endMockSession();
    renderAdmin('/admin/pedidos');
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/admin/login'));
    expect(await screen.findByRole('button', { name: /Ingresar|Iniciar sesión/ })).toBeInTheDocument();
  });

  it('con sesión muestra el 404', async () => {
    renderAdmin('/admin/pedidos');
    expect(await screen.findByRole('heading', { name: 'ERROR 404' })).toBeInTheDocument();
  });
});
