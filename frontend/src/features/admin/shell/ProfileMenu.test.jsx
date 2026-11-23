import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

async function openProfile(user) {
  renderAdmin('/admin');
  await user.click(await screen.findByRole('button', { name: /Administrador/ }));
}

describe('Barra superior del panel', () => {
  it('edita el nombre desde el menú de perfil y lo muestra al guardar (PATCH /api/auth/perfil)', async () => {
    const user = userEvent.setup();
    await openProfile(user);
    const name = screen.getByLabelText('Nombre');
    await user.clear(name);
    await user.type(name, 'Soy admin');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await screen.findByText('Perfil actualizado.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Soy admin/ })).toHaveAttribute('aria-expanded', 'false');
  });

  it('no envía una contraseña nueva que no cumple la regla', async () => {
    const user = userEvent.setup();
    await openProfile(user);
    await user.type(screen.getByLabelText('Cambiar Contraseña'), 'corta');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('La contraseña debe tener al menos 8 caracteres, con mayúsculas y minúsculas.'),
    );
  });

  it('pide la contraseña actual para cambiar el correo y la valida en el servidor', async () => {
    const user = userEvent.setup();
    await openProfile(user);
    expect(screen.queryByLabelText('Contraseña actual')).not.toBeInTheDocument();
    const email = screen.getByLabelText('Cambiar Correo');
    await user.clear(email);
    await user.type(email, 'nuevo@vintagitozzz.test');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Ingresa tu contraseña actual para cambiar el correo o la contraseña.'),
    );
    await user.type(screen.getByLabelText('Contraseña actual'), 'NoEsLaClave1');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('La contraseña actual no es correcta'));
    await user.clear(screen.getByLabelText('Contraseña actual'));
    await user.type(screen.getByLabelText('Contraseña actual'), env.mockAdminPassword);
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await screen.findByText('Perfil actualizado.')).toBeInTheDocument();
  }, 20_000);

  it('la medida compacta del wireframe aplica solo con puntero fino: en táctil los campos y Guardar conservan 44 px', async () => {
    await openProfile(userEvent.setup());
    for (const label of ['Nombre', 'Cambiar Correo', 'Cambiar Contraseña']) {
      expect(screen.getByLabelText(label)).toHaveClass('h-11', 'lg:pointer-fine:h-[18px]');
      expect(screen.getByLabelText(label)).not.toHaveClass('lg:h-[18px]');
    }
    expect(screen.getByRole('button', { name: 'Guardar' })).toHaveClass('min-h-11', 'lg:pointer-fine:min-h-7');
    expect(screen.getByRole('button', { name: 'Guardar' })).not.toHaveClass('lg:min-h-7');
  });

  it('se cierra con Escape y devuelve el foco al botón del perfil', async () => {
    const user = userEvent.setup();
    await openProfile(user);
    expect(screen.getByLabelText('Cambiar Correo')).toHaveValue(admin().email);
    await user.keyboard('{Escape}');
    expect(screen.queryByLabelText('Nombre')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Administrador/ })).toHaveFocus();
  });

  it('el buscador «Buscar en tu tienda…» lleva a Inventario con ?q=', async () => {
    const user = userEvent.setup();
    renderAdmin('/admin');
    await user.type(await screen.findByRole('searchbox', { name: 'Buscar en tu tienda' }), 'jean azul{Enter}');
    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/admin/inventario?q=jean+azul'));
  });
});
