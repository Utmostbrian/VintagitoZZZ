import { Navigate, useLocation } from 'react-router';
import { useAuth } from '@/context/AuthContext';
import { homePathForRole } from './sections';

/** Sin sesión válida no se entra a ninguna pantalla del panel (RF-15). */
export function RequireRole({ roles, children }) {
  const { status, user } = useAuth();
  const location = useLocation();
  if (status === 'checking') return <p className="p-8 text-muted" role="status">Verificando sesión…</p>;
  if (status !== 'authenticated') return <Navigate to="/admin/login" replace state={{ from: location }} />;
  if (roles && !roles.includes(user.rol)) return <Navigate to={homePathForRole(user.rol)} replace />;
  return children;
}
