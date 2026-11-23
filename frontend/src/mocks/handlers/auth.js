import { http, HttpResponse } from 'msw';
import { env } from '@/lib/env';
import { db } from '../db';
import { apiPath, errorResponse } from '../http';

// Decisión del equipo (PRD 2.1): 5 intentos fallidos bloquean 15 minutos.
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_WINDOW_MS = 15 * 60_000;
const INVALID_CREDENTIALS = 'Correo o contraseña incorrectos';

let activeSession = null;

const sessionPayload = (user) => ({
  access_token: `mock-${user.id}-${Date.now()}`,
  usuario: { id: user.id, nombre: user.nombre, email: user.email, rol: user.rol },
});

/** Clave vigente de la cuenta: la que se fijó en esta sesión del mock o la de VITE_MOCK_ADMIN_PASSWORD. */
const mockPasswordOf = (email) => db.passwords.get(email) ?? env.mockAdminPassword;

function recentFailures(email, now) {
  const attempts = (db.loginAttempts.get(email) ?? []).filter((time) => now - time < LOCK_WINDOW_MS);
  db.loginAttempts.set(email, attempts);
  return attempts;
}

export const authHandlers = [
  http.post(apiPath('/api/auth/login'), async ({ request }) => {
    const { email = '', password = '' } = await request.json();
    const now = Date.now();
    const normalizedEmail = email.trim().toLowerCase();
    if (recentFailures(normalizedEmail, now).length >= MAX_FAILED_ATTEMPTS) {
      return errorResponse(429, 'ACCESO_BLOQUEADO', 'El acceso está bloqueado por 15 minutos');
    }
    const user = db.users.find((item) => item.email === normalizedEmail && item.activo);
    const expectedPassword = mockPasswordOf(normalizedEmail);
    const validPassword = Boolean(expectedPassword) && password === expectedPassword;
    if (!user || !validPassword) {
      db.loginAttempts.get(normalizedEmail).push(now);
      return errorResponse(401, 'CREDENCIALES_INVALIDAS', INVALID_CREDENTIALS);
    }
    db.loginAttempts.delete(normalizedEmail);
    activeSession = user;
    return HttpResponse.json(sessionPayload(user));
  }),

  http.post(apiPath('/api/auth/refresh'), () =>
    activeSession
      ? HttpResponse.json(sessionPayload(activeSession))
      : errorResponse(401, 'SESION_VENCIDA', 'La sesión venció'),
  ),

  http.post(apiPath('/api/auth/logout'), () => {
    activeSession = null;
    return new HttpResponse(null, { status: 204 });
  }),

  http.patch(apiPath('/api/auth/perfil'), async ({ request }) => {
    if (!activeSession) return errorResponse(401, 'SESION_VENCIDA', 'La sesión venció');
    const { nombre, email, password_actual: currentPassword, password_nueva: newPassword } = await request.json();
    const changesCredentials = Boolean(newPassword) || (Boolean(email) && email !== activeSession.email);
    if (changesCredentials && currentPassword !== mockPasswordOf(activeSession.email)) {
      return errorResponse(401, 'CLAVE_ACTUAL_INCORRECTA', 'La contraseña actual no es correcta');
    }
    if (changesCredentials) {
      db.passwords.delete(activeSession.email);
      db.passwords.set(email || activeSession.email, newPassword || currentPassword);
    }
    Object.assign(activeSession, { ...(nombre ? { nombre } : {}), ...(email ? { email } : {}) });
    return HttpResponse.json(sessionPayload(activeSession).usuario);
  }),
];

/** Exportado para que los handlers del panel validen sesión y rol igual que el middleware del Core API. */
export function requireRole(roles) {
  if (!activeSession) return errorResponse(401, 'SESION_VENCIDA', 'La sesión venció');
  if (!roles.includes(activeSession.rol)) return errorResponse(403, 'SIN_PERMISO', 'No tienes permiso para esta sección');
  return null;
}

export const currentUser = () => activeSession;
