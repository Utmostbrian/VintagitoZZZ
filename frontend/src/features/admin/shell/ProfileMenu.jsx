import { useEffect, useId, useRef, useState } from 'react';
import { ROLES, useAuth } from '@/context/AuthContext';
import { PRESENCE_RISE_CLASS, usePresence } from '@/hooks/usePresence';
import { updateProfile } from '@/services/authService';
import { isStrongPassword, WEAK_PASSWORD_MESSAGE } from '../auth/passwordPolicy';
import { FormError, useFormSubmit } from '../auth/useFormSubmit';

// Un nombre de una sola palabra usa sus dos primeras letras, como «AD» de «Administrador» en el wireframe.
const initialsOf = (name) => {
  const words = name.trim().split(/\s+/);
  const letters = words.length > 1 ? words.map((word) => word[0]).join('') : words[0];
  return letters.slice(0, 2).toUpperCase();
};

function ProfileField({ label, ...inputProps }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-[0.65rem] leading-[11px] font-semibold">
        {label}
      </label>
      <input id={id} className="block h-11 w-full rounded-[3px] bg-paper px-1 text-xs text-ink lg:pointer-fine:h-5 lg:pointer-fine:text-[0.65rem]" {...inputProps} />
    </div>
  );
}

function ProfileForm({ user, onSaved }) {
  const { updateUser } = useAuth();
  const [form, setForm] = useState({ nombre: user.nombre, email: user.email, password: '', currentPassword: '' });
  const setField = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  // El contrato de PATCH /api/auth/perfil exige la contraseña actual para cambiar correo o contraseña.
  const changesCredentials = form.email !== user.email || form.password !== '';
  const { pending, error, submit } = useFormSubmit(async () => {
    const { nombre, email, password, currentPassword } = form;
    if (password && !isStrongPassword(password)) {
      throw new FormError(WEAK_PASSWORD_MESSAGE);
    }
    if (changesCredentials && !currentPassword) {
      throw new FormError('Ingresa tu contraseña actual para cambiar el correo o la contraseña.');
    }
    const changes = {
      nombre,
      ...(email !== user.email && { email }),
      ...(password && { password_nueva: password }),
      ...(changesCredentials && { password_actual: currentPassword }),
    };
    updateUser(await updateProfile(changes));
    onSaved();
  });

  return (
    <form onSubmit={submit} className="space-y-3.5">
      <ProfileField label="Nombre" required autoComplete="name" value={form.nombre} onChange={setField('nombre')} />
      <ProfileField label="Cambiar Correo" type="email" required autoComplete="email" value={form.email} onChange={setField('email')} />
      <ProfileField label="Cambiar Contraseña" type="password" autoComplete="new-password" value={form.password} onChange={setField('password')} />
      {changesCredentials && (
        <ProfileField
          label="Contraseña actual"
          type="password"
          autoComplete="current-password"
          value={form.currentPassword}
          onChange={setField('currentPassword')}
        />
      )}
      <p role="alert" className="text-xs empty:hidden">
        {error}
      </p>
      <button
        type="submit"
        disabled={pending}
        className="min-h-11 w-full rounded-sm border border-paper text-xs font-semibold hover:bg-strong disabled:opacity-60 lg:pointer-fine:min-h-7"
      >
        {pending ? 'Guardando…' : 'Guardar'}
      </button>
    </form>
  );
}

/** Avatar de la barra superior; despliega la edición de nombre, correo y contraseña de la cuenta. */
export function ProfileMenu() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const container = useRef(null);
  const trigger = useRef(null);
  const panelId = useId();
  const { mounted, presenceProps } = usePresence(open);

  useEffect(() => {
    if (!open) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!container.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    return () => document.removeEventListener('mousedown', closeOnOutsideClick);
  }, [open]);

  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };

  return (
    // El Escape se escucha en el contenedor para cerrar desde cualquier campo del formulario.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div ref={container} className="relative lg:w-[194px]" onKeyDown={(event) => event.key === 'Escape' && open && close()}>
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-11 items-center gap-[5px] text-left"
      >
        <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full bg-paper text-xs font-semibold text-ink">
          {initialsOf(user.nombre)}
        </span>
        <span className="sr-only sm:not-sr-only sm:leading-tight lg:-translate-y-0.5">
          <span className="block text-[0.82rem] font-medium">{user.nombre}</span>
          <span className="mt-[3px] block text-[0.68rem] text-paper/80">{user.rol === ROLES.admin ? 'Cuenta principal' : 'Curador'}</span>
        </span>
      </button>
      {mounted && (
        <div
          id={panelId}
          {...presenceProps}
          className={`absolute top-[calc(100%+17px)] right-0 w-[min(18rem,calc(100vw-2rem))] bg-ink pt-4 pr-5 pb-[27px] pl-[17px] text-paper lg:-left-2 lg:w-auto ${PRESENCE_RISE_CLASS}`}
        >
          <ProfileForm user={user} onSaved={close} />
        </div>
      )}
    </div>
  );
}
