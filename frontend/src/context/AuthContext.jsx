import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { clearChatHistory } from '@/lib/chatHistory';
import { setAccessToken } from '@/services/apiClient';
import * as authService from '@/services/authService';

const AuthContext = createContext(null);

/** Rol de cada sección del panel (TRD §5, «Autorización»): el curador solo ve Inventario. */
export const ROLES = Object.freeze({ admin: 'admin', curator: 'curador' });

/**
 * Sesión del panel. El access token queda en memoria y al recargar se renueva con la
 * cookie HttpOnly de refresh (TRD §5). La autorización real la hace el servidor.
 */
export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: 'checking', user: null });

  const applySession = useCallback((session) => {
    setAccessToken(session.access_token);
    clearChatHistory(session.usuario.id);
    setState({ status: 'authenticated', user: session.usuario });
    return session.usuario;
  }, []);

  useEffect(() => {
    authService
      .refreshSession()
      .then(applySession)
      .catch(() => setState({ status: 'anonymous', user: null }));
  }, [applySession]);

  const signIn = useCallback((credentials) => authService.login(credentials).then(applySession), [applySession]);

  const signOut = useCallback(async () => {
    await authService.logout().catch(() => {});
    setAccessToken(null);
    clearChatHistory();
    setState({ status: 'anonymous', user: null });
  }, []);

  const updateUser = useCallback((user) => setState((current) => ({ ...current, user })), []);

  const value = useMemo(() => ({ ...state, signIn, signOut, updateUser }), [state, signIn, signOut, updateUser]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return auth;
}

/** El precio de compra y la ganancia bruta de cada prenda son solo del administrador (TRD §5). */
export const useIsAdmin = () => useAuth().user?.rol === ROLES.admin;
