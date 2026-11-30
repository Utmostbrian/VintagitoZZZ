import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { describe, expect, it } from 'vitest';
import { db } from '@/mocks/db';
import { errorResponse } from '@/mocks/http';
import { server } from '@/mocks/server';
import { renderAdmin } from '@/test/renderAdmin';

const ADMIN_EMAIL = db.users.find((user) => user.rol === 'admin').email;
const location = () => screen.getByTestId('location');
const codeBox = (position) => screen.getByLabelText(`Dígito ${position} de 6`);
const typedCode = () => [1, 2, 3, 4, 5, 6].map((position) => codeBox(position).value).join('');

async function requestCode(user) {
  renderAdmin('/admin/recuperar');
  await user.type(await screen.findByLabelText('Correo electrónico'), ADMIN_EMAIL);
  await user.click(screen.getByRole('button', { name: 'Enviar código' }));
  await screen.findByRole('heading', { name: 'Código de Verificación' });
}

async function typeCode(user, code) {
  await user.type(screen.getByLabelText('Dígito 1 de 6'), code);
  await user.click(screen.getByRole('button', { name: 'Verificar' }));
}

describe('Recuperación de contraseña (P-08)', () => {
  it('pide el código, lo verifica y cambia la clave hasta volver al inicio de sesión', async () => {
    const user = userEvent.setup();
    await requestCode(user);
    expect(location()).toHaveTextContent('/admin/recuperar/codigo');
    await typeCode(user, db.passwordResets.get(ADMIN_EMAIL).code);
    await user.type(await screen.findByLabelText('Nueva contraseña'), 'NuevaClave2026');
    await user.type(screen.getByLabelText('Confirmar contraseña'), 'NuevaClave2026');
    await user.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));
    await waitFor(() => expect(location()).toHaveTextContent(/^\/admin\/login$/));
    expect(screen.queryByText('Tu contraseña se actualizó. Ingresa con la nueva.')).not.toBeInTheDocument();
  });

  it('avisa si el código es incorrecto y no avanza', async () => {
    const user = userEvent.setup();
    await requestCode(user);
    const wrongCode = db.passwordResets.get(ADMIN_EMAIL).code === '000000' ? '111111' : '000000';
    await typeCode(user, wrongCode);
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('El código no es válido o ya venció'));
    expect(location()).toHaveTextContent('/admin/recuperar/codigo');
  });

  it('«Reenviar» genera un código nuevo y vacía las casillas, sin aviso emergente', async () => {
    const user = userEvent.setup();
    await requestCode(user);
    const firstCode = db.passwordResets.get(ADMIN_EMAIL).code;
    db.passwordResets.get(ADMIN_EMAIL).code = `x${firstCode}`;
    await user.type(codeBox(1), '123');
    await user.click(screen.getByRole('button', { name: 'Reenviar' }));
    await waitFor(() => expect(db.passwordResets.get(ADMIN_EMAIL).code).toMatch(/^\d{6}$/));
    await waitFor(() => expect(typedCode()).toBe(''));
    expect(screen.queryByText('Te enviamos un código nuevo.')).not.toBeInTheDocument();
  });

  it('corregir una casilla con el cursor detrás del dígito lo reemplaza sin tocar la siguiente', async () => {
    const user = userEvent.setup();
    renderAdmin('/admin/recuperar/codigo', { state: { email: ADMIN_EMAIL } });
    await user.type(await screen.findByLabelText('Dígito 1 de 6'), '123456');
    await user.type(codeBox(3), '9', { initialSelectionStart: 1, initialSelectionEnd: 1 });
    expect(typedCode()).toBe('129456');
  });

  it('«Reenviar» reemplaza el error anterior de verificación con su propio resultado', async () => {
    const user = userEvent.setup();
    await requestCode(user);
    const wrongCode = db.passwordResets.get(ADMIN_EMAIL).code === '000000' ? '111111' : '000000';
    await typeCode(user, wrongCode);
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('El código no es válido o ya venció'));
    server.use(http.post('*/api/auth/recuperar', () => errorResponse(429, 'DEMASIADAS', 'Espera un minuto antes de pedir otro código')));
    await user.click(screen.getByRole('button', { name: 'Reenviar' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent(/^Espera un minuto antes de pedir otro código$/));
  });

  it('valida en el navegador la regla de la clave y que ambas coincidan', async () => {
    const user = userEvent.setup();
    renderAdmin('/admin/recuperar/nueva-clave', { state: { resetToken: 'sin-uso' } });
    await user.type(await screen.findByLabelText('Nueva contraseña'), 'Clave2026Ab');
    await user.type(screen.getByLabelText('Confirmar contraseña'), 'Clave2026Ab');
    await user.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('La contraseña debe tener al menos 12 caracteres, con mayúsculas y minúsculas.'));
    await user.clear(screen.getByLabelText('Nueva contraseña'));
    await user.type(screen.getByLabelText('Nueva contraseña'), 'NuevaClave2026');
    await user.click(screen.getByRole('button', { name: 'Cambiar contraseña' }));
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Las contraseñas no coinciden.'));
  });

  it('la bajada de «Cambia tu contraseña» corta tras «caracteres,» y ocupa dos renglones, como su SVG', async () => {
    renderAdmin('/admin/recuperar/nueva-clave', { state: { resetToken: 'token-sintetico' } });
    const intro = await screen.findByText(/Crea una contraseña de al menos/);
    expect(intro.innerHTML).toMatch(/caracteres,<br>combinando/);
    expect(intro).toHaveClass('max-w-[360px]');
  });

  // El SVG dibuja «Cambiar contraseña» de 200 px y los otros dos botones de 141; el texto solo llega a 199.
  it('«Cambiar contraseña» toma los 200 px de ancho de su SVG', async () => {
    renderAdmin('/admin/recuperar/nueva-clave', { state: { resetToken: 'token-sintetico' } });
    expect(await screen.findByRole('button', { name: 'Cambiar contraseña' })).toHaveClass('min-w-[200px]');
  });

  it.each([
    ['Enviar código', '/admin/recuperar', undefined],
    ['Verificar', '/admin/recuperar/codigo', { email: ADMIN_EMAIL }],
  ])('«%s» conserva los 141 px de su SVG', async (name, path, state) => {
    renderAdmin(path, { state });
    expect(await screen.findByRole('button', { name })).toHaveClass('min-w-[141px]');
  });

  it('sin pasar por el paso anterior vuelve a «Olvidaste tu contraseña»', async () => {
    renderAdmin('/admin/recuperar/codigo');
    expect(await screen.findByRole('heading', { name: 'Olvidaste tu contraseña' })).toBeInTheDocument();
    renderAdmin('/admin/recuperar/nueva-clave');
    expect(await screen.findAllByRole('heading', { name: 'Olvidaste tu contraseña' })).toHaveLength(2);
  });
});
