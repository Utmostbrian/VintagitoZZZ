import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { env } from '@/lib/env';
import { db } from '@/mocks/db';
import { expectFadesOut, stubExitAnimation } from '@/test/exitAnimation';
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
  it('Escape cierra el menú de perfil con un desvanecido, sin cortes', async () => {
    const exit = stubExitAnimation();
    const user = userEvent.setup();
    await openProfile(user);
    const trigger = screen.getByRole('button', { name: /Administrador/ });
    const panel = document.getElementById(trigger.getAttribute('aria-controls'));
    await user.keyboard('{Escape}');
    expect(trigger).toHaveFocus();
    await expectFadesOut(panel, exit);
  });

  it('edita el nombre desde el menú de perfil y lo muestra al guardar, sin aviso emergente (PATCH /api/auth/perfil)', async () => {
    const user = userEvent.setup();
    await openProfile(user);
    const name = screen.getByLabelText('Nombre');
    await user.clear(name);
    await user.type(name, 'Soy admin');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await screen.findByRole('button', { name: /Soy admin/ })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Perfil actualizado.')).not.toBeInTheDocument();
  });

  it('no envía una contraseña nueva que no cumple la regla', async () => {
    const user = userEvent.setup();
    await openProfile(user);
    await user.type(screen.getByLabelText('Cambiar Contraseña'), 'corta');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('La contraseña debe tener al menos 12 caracteres, con mayúsculas y minúsculas.'),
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
    await waitFor(() => expect(screen.queryByLabelText('Contraseña actual')).not.toBeInTheDocument());
    expect(screen.queryByText('Perfil actualizado.')).not.toBeInTheDocument();
  }, 20_000);

  it('la medida compacta del wireframe aplica solo con puntero fino: en táctil los campos y Guardar conservan 44 px', async () => {
    await openProfile(userEvent.setup());
    for (const label of ['Nombre', 'Cambiar Correo', 'Cambiar Contraseña']) {
      expect(screen.getByLabelText(label)).toHaveClass('h-11', 'lg:pointer-fine:h-5');
      expect(screen.getByLabelText(label)).not.toHaveClass('lg:h-5');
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

  it('el menú lateral está siempre a la vista: no hay botón «Abrir menú» ni menú desplegable', async () => {
    renderAdmin('/admin');
    expect(await screen.findByRole('navigation', { name: 'Panel' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Abrir menú' })).not.toBeInTheDocument();
  });

  it('desde lg el nombre y el rol suben 2 px, a la línea del SVG, sin mover el avatar', async () => {
    renderAdmin('/admin');
    const trigger = await screen.findByRole('button', { name: /Administrador/ });
    const names = within(trigger).getByText(admin().nombre).parentElement;
    expect(names).toHaveClass('lg:-translate-y-0.5');
    expect(within(trigger).getByText('AD')).not.toHaveClass('lg:-translate-y-0.5');
  });

  it('el avatar usa dos letras: las dos primeras de un nombre de una palabra o las iniciales de dos palabras', async () => {
    const user = userEvent.setup();
    await openProfile(user);
    const trigger = screen.getByRole('button', { name: /Administrador/ });
    expect(within(trigger).getByText('AD')).toBeInTheDocument();
    const name = screen.getByLabelText('Nombre');
    await user.clear(name);
    await user.type(name, 'Soy admin');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(within(await screen.findByRole('button', { name: /Soy admin/ })).getByText('SA')).toBeInTheDocument();
  });

  it('en /admin el menú lateral marca «Inicio» como la sección actual', async () => {
    renderAdmin('/admin');
    const nav = await screen.findByRole('navigation', { name: 'Panel' });
    expect(within(nav).getByRole('link', { name: 'Inicio' })).toHaveAttribute('aria-current', 'page');
  });
});
