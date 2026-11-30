import { useId, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { changePassword } from '@/services/authService';
import { AuthLayout, FormAlert, RecoveryButton } from './AuthLayout';
import { isStrongPassword, MIN_PASSWORD_LENGTH, WEAK_PASSWORD_MESSAGE } from './passwordPolicy';
import { FormError, useFormSubmit } from './useFormSubmit';

function PasswordInput({ label, value, onChange }) {
  const id = useId();
  return (
    <>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        type="password"
        autoComplete="new-password"
        required
        placeholder={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full rounded-[10px] border-2 border-ink px-4 text-center text-base placeholder:text-muted"
      />
    </>
  );
}

/** Último paso de la recuperación: fija la clave nueva con el token del código verificado. */
export default function ChangePasswordPage() {
  const navigate = useNavigate();
  const resetToken = useLocation().state?.resetToken;
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const { pending, error, submit } = useFormSubmit(async () => {
    if (!isStrongPassword(password)) {
      throw new FormError(WEAK_PASSWORD_MESSAGE);
    }
    if (password !== confirmation) throw new FormError('Las contraseñas no coinciden.');
    await changePassword({ reset_token: resetToken, password });
    navigate('/admin/login', { replace: true });
  });

  if (!resetToken) return <Navigate to="/admin/recuperar" replace />;

  return (
    <AuthLayout title="Cambia tu contraseña">
      <p className="mt-1.5 max-w-[360px] text-base leading-snug">
        Crea una contraseña de al menos {MIN_PASSWORD_LENGTH} caracteres,
        <br />
        combinando mayúsculas y minúsculas.
      </p>
      <form onSubmit={submit} className="mt-[23px] flex w-full max-w-[309px] flex-col items-center gap-[21px]">
        <PasswordInput label="Nueva contraseña" value={password} onChange={setPassword} />
        <PasswordInput label="Confirmar contraseña" value={confirmation} onChange={setConfirmation} />
        <FormAlert message={error} className="-my-[13.5px]" />
        <RecoveryButton pending={pending} pendingLabel="Guardando…" minWidth="min-w-[200px]">
          Cambiar contraseña
        </RecoveryButton>
      </form>
    </AuthLayout>
  );
}
