import { useAuth } from '@/context/AuthContext';

const initialsOf = (name) =>
  name
    .split(/\s+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

/** Avatar y nombre de la cuenta en la barra superior. La unidad de autenticación agrega la edición del perfil. */
export function ProfileMenu() {
  const { user } = useAuth();
  return (
    <div className="flex items-center gap-3">
      <span aria-hidden="true" className="flex size-10 items-center justify-center rounded-full bg-paper text-sm font-semibold text-ink">
        {initialsOf(user.nombre)}
      </span>
      <span className="hidden leading-tight sm:block">
        <span className="block text-sm font-medium">{user.nombre}</span>
        <span className="block text-xs text-paper/80">{user.rol === 'admin' ? 'Cuenta principal' : 'Curador'}</span>
      </span>
    </div>
  );
}
