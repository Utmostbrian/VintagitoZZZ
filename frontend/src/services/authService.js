import { apiRequest } from './apiClient';

/** Sesión del panel (TRD §4 y §5): access token en memoria, refresh en cookie HttpOnly. */
export const login = (credentials) => apiRequest('/api/auth/login', { method: 'POST', body: credentials });

// Una sola renovación en vuelo: dos POST con la misma cookie compiten por rotarla (StrictMode monta el
// efecto dos veces) y el perdedor recibe 401.
let refreshInFlight = null;
export const refreshSession = () =>
  (refreshInFlight ??= apiRequest('/api/auth/refresh', { method: 'POST' }).finally(() => {
    refreshInFlight = null;
  }));

export const logout = () => apiRequest('/api/auth/logout', { method: 'POST' });
export const requestPasswordReset = (email) =>
  apiRequest('/api/auth/recuperar', { method: 'POST', body: { email } });
export const verifyResetCode = (payload) =>
  apiRequest('/api/auth/recuperar/verificar', { method: 'POST', body: payload });
export const changePassword = (payload) =>
  apiRequest('/api/auth/recuperar/cambiar', { method: 'POST', body: payload });
export const updateProfile = (profile) => apiRequest('/api/auth/perfil', { method: 'PATCH', body: profile });
