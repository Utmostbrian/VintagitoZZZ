import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { env } from '@/lib/env';
import { db } from '@/mocks/db';
import { metaContent } from '@/test/head';
import { endMockSession, renderAdmin } from '@/test/renderAdmin';

const emailOf = (role) => db.users.find((user) => user.rol === role).email;

async function submitLogin(user, { email, password }) {
  await user.clear(await screen.findByLabelText('Correo electrónico'));
  await user.type(screen.getByLabelText('Correo electrónico'), email);
  await user.clear(screen.getByLabelText('Contraseña'));
  await user.type(screen.getByLabelText('Contraseña'), password);
  await user.click(screen.getByRole('button', { name: 'Ingresar al panel' }));
}

afterEach(endMockSession);

describe('LoginPage (P-08)', () => {
  it('el panel pide a los buscadores no indexarlo', async () => {
    renderAdmin('/admin/login');
    await screen.findByLabelText('Correo electrónico');
    expect(metaContent('name="robots"')).toBe('noindex, nofollow');
  });

  it('muestra el mismo mensaje para un correo inexistente y una clave incorrecta (RNF-06)', async () => {
    const user = userEvent.setup();
    renderAdmin('/admin/login');
    await submitLogin(user, { email: 'nadie@vintagitozzz.test', password: 'otra' });
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/^Correo o contraseña incorrectos$/));
    await submitLogin(user, { email: emailOf('admin'), password: 'otra' });
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/^Correo o contraseña incorrectos$/));
  });

  it('informa el bloqueo de 15 minutos al sexto intento y no abre sesión (CP-04)', async () => {
    const user = userEvent.setup();
    renderAdmin('/admin/login');
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await submitLogin(user, { email: emailOf('admin'), password: 'incorrecta' });
      await screen.findByText('Correo o contraseña incorrectos');
    }
    await submitLogin(user, { email: emailOf('admin'), password: env.mockAdminPassword });
    expect(await screen.findByText(/bloqueado por 15 minutos/)).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/admin/login');
  }, 20_000);

  it('lleva al curador directo a Inventario (RF-15)', async () => {
    const user = userEvent.setup();
    renderAdmin('/admin/login');
    await submitLogin(user, { email: emailOf('curador'), password: env.mockAdminPassword });
    expect(await screen.findByRole('heading', { name: 'Inventario' })).toBeInTheDocument();
    expect(screen.getByTestId('location')).toHaveTextContent('/admin/inventario');
  });

  it('el enlace «¿Olvidaste tu contraseña?» tiene un área táctil de 44 px de alto', async () => {
    renderAdmin('/admin/login');
    expect(await screen.findByRole('link', { name: '¿Olvidaste tu contraseña?' })).toHaveClass('min-h-11');
  });

  it('con «Recuérdame» deja el correo escrito para la próxima vez, sin guardar la clave', async () => {
    const user = userEvent.setup();
    const { unmount } = renderAdmin('/admin/login');
    await user.click(await screen.findByRole('checkbox', { name: 'Recuérdame' }));
    await submitLogin(user, { email: emailOf('admin'), password: env.mockAdminPassword });
    await screen.findByText(/^\/admin$/);
    expect(JSON.stringify(localStorage)).not.toContain(env.mockAdminPassword);
    unmount();
    await endMockSession();
    renderAdmin('/admin/login');
    expect(await screen.findByLabelText('Correo electrónico')).toHaveValue(emailOf('admin'));
  });
});
