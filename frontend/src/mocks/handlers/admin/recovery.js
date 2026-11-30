import { http, HttpResponse } from 'msw';
import { isStrongPassword, MIN_PASSWORD_LENGTH } from '@/features/admin/auth/passwordPolicy';
import { db } from '../../db';
import { apiPath, errorResponse } from '../../http';

// Contrato en docs/api/openapi-panel-adicional.yaml.
const CODE_LIFETIME_MS = 10 * 60_000;
const RESET_TOKEN_LIFETIME_MS = 10 * 60_000;
const MAX_FAILED_CODE_ATTEMPTS = 5;
const INVALID_CODE = 'El código no es válido o ya venció';

const randomCode = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');

const findReset = (predicate) => [...db.passwordResets.entries()].find(([, reset]) => predicate(reset));

function rejectCode(email, reset) {
  reset.failedAttempts += 1;
  if (reset.failedAttempts >= MAX_FAILED_CODE_ATTEMPTS) db.passwordResets.delete(email);
  return errorResponse(401, 'CODIGO_INVALIDO', INVALID_CODE);
}

/**
 * Recuperación de contraseña del panel. La respuesta a /recuperar es la misma exista o no el
 * correo, para no revelar qué cuentas hay (TRD §5). El mock no envía correos: el código se
 * escribe en la consola del navegador para poder probar el flujo en desarrollo.
 */
export const recoveryHandlers = [
  http.post(apiPath('/api/auth/recuperar'), async ({ request }) => {
    const email = String((await request.json()).email ?? '').trim().toLowerCase();
    const user = db.users.find((item) => item.email === email && item.activo);
    if (user) {
      const code = randomCode();
      db.passwordResets.set(email, { code, expiresAt: Date.now() + CODE_LIFETIME_MS, failedAttempts: 0, token: null });
      console.info(`[mock] Código de recuperación para ${email}: ${code}`);
    }
    return new HttpResponse(null, { status: 202 });
  }),

  http.post(apiPath('/api/auth/recuperar/verificar'), async ({ request }) => {
    const { email = '', codigo = '' } = await request.json();
    const normalizedEmail = email.trim().toLowerCase();
    const reset = db.passwordResets.get(normalizedEmail);
    if (!reset || reset.token || Date.now() > reset.expiresAt) return errorResponse(401, 'CODIGO_INVALIDO', INVALID_CODE);
    if (reset.code !== codigo) return rejectCode(normalizedEmail, reset);
    reset.token = crypto.randomUUID();
    reset.expiresAt = Date.now() + RESET_TOKEN_LIFETIME_MS;
    return HttpResponse.json({ reset_token: reset.token });
  }),

  http.post(apiPath('/api/auth/recuperar/cambiar'), async ({ request }) => {
    const { reset_token: resetToken, password = '' } = await request.json();
    const entry = resetToken && findReset((reset) => reset.token === resetToken && Date.now() <= reset.expiresAt);
    if (!entry) return errorResponse(401, 'TOKEN_INVALIDO', 'El enlace de recuperación ya no es válido. Pide un código nuevo.');
    if (!isStrongPassword(password)) {
      return errorResponse(422, 'CLAVE_DEBIL', `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres, con mayúsculas y minúsculas`);
    }
    db.passwordResets.delete(entry[0]);
    db.passwords.set(entry[0], password);
    return new HttpResponse(null, { status: 204 });
  }),
];
