import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router';
import { useAuth } from '@/context/AuthContext';
import { homePathForRole } from '../shell/sections';
import { AuthLayout, FormAlert } from './AuthLayout';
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
      <form onSubmit={submit} className="flex flex-col px-6 pt-[25px] pb-[39px] sm:pr-[45px] sm:pl-[42px]">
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
          className="mt-[34px]"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Link to="/admin/recuperar" className="mt-0.5 flex min-h-11 items-center self-end text-[0.8rem] text-paper hover:underline">
          ¿Olvidaste tu contraseña?
        </Link>
        <label className="-mt-[22px] flex min-h-11 items-center gap-1.5 self-start text-sm font-semibold text-paper">
          <input
            type="checkbox"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
            className="size-3 appearance-none rounded-none bg-paper checked:border-[3px] checked:border-paper checked:bg-ink"
          />
          Recuérdame
        </label>
        <FormAlert message={error} className="text-center text-paper" />
        <button
          type="submit"
          disabled={pending}
          className="mt-[7px] min-h-12 min-w-[217px] self-center rounded-[10px] border-2 border-paper px-[26px] text-[1.3rem] font-medium text-paper hover:bg-strong disabled:opacity-60"
        >
          {pending ? 'Ingresando…' : 'Ingresar al panel'}
        </button>
      </form>
    </AuthLayout>
  );
}
