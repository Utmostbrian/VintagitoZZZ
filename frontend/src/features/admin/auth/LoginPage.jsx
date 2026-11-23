import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { useAuth } from '@/context/AuthContext';
import { homePathForRole } from '../shell/sections';
import { AuthLayout } from './AuthLayout';
import { IconField } from './IconField';
import { useFormSubmit } from './useFormSubmit';

// Solo el correo: la clave y los tokens nunca van a localStorage (TRD §5).
const REMEMBERED_EMAIL_KEY = 'vtz-admin-correo';

function readRememberedEmail() {
  try {
    return localStorage.getItem(REMEMBERED_EMAIL_KEY) ?? '';
  } catch {
    return '';
  }
}

function saveRememberedEmail(email, remember) {
  try {
    if (remember) localStorage.setItem(REMEMBERED_EMAIL_KEY, email);
    else localStorage.removeItem(REMEMBERED_EMAIL_KEY);
  } catch {
    // Sin almacenamiento (modo privado) solo se pierde la comodidad de recordar el correo.
  }
}

const returnPath = (from) => (from ? `${from.pathname}${from.search ?? ''}` : null);

/** P-08: inicio de sesión del panel (RF-15, RNF-06). El mensaje de error lo decide el servidor. */
export default function LoginPage() {
  const { status, user, signIn } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState(readRememberedEmail);
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(() => Boolean(readRememberedEmail()));
  const { pending, error, submit } = useFormSubmit(async () => {
    await signIn({ email, password });
    saveRememberedEmail(email, remember);
  });

  if (status === 'authenticated') {
    return <Navigate to={returnPath(location.state?.from) ?? homePathForRole(user.rol)} replace />;
  }

  return (
    <AuthLayout subtitle="Panel de administración">
      <form onSubmit={submit} className="flex flex-col px-6 pt-[30px] pb-[38px] sm:px-[42px]">
        <IconField
          label="Correo electrónico"
          icon="mail"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <IconField
          label="Contraseña"
          icon="lock"
          type="password"
          autoComplete="current-password"
          required
          className="mt-[37px]"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Link to="/admin/recuperar" className="mt-3 self-end py-1 text-[0.8rem] text-paper hover:underline">
          ¿Olvidaste tu contraseña?
        </Link>
        <label className="flex min-h-11 items-center gap-2 self-start text-sm font-semibold text-paper">
          <input
            type="checkbox"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
            className="size-3 appearance-none rounded-none bg-paper checked:border-[3px] checked:border-paper checked:bg-ink"
          />
          Recuérdame
        </label>
        <p role="alert" className="min-h-6 text-center text-sm text-paper">
          {error}
        </p>
        <button
          type="submit"
          disabled={pending}
          className="mt-3 min-h-12 self-center rounded-lg border-2 border-paper px-7 text-xl font-medium text-paper hover:bg-strong disabled:opacity-60"
        >
          {pending ? 'Ingresando…' : 'Ingresar al panel'}
        </button>
      </form>
    </AuthLayout>
  );
}
