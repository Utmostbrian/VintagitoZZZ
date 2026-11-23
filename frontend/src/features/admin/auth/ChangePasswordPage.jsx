import { useId, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useToast } from '@/components/ui/Toast';
import { changePassword } from '@/services/authService';
import { AuthLayout, FormAlert, RecoveryButton } from './AuthLayout';
import { isStrongPassword } from './passwordPolicy';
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
        className="h-11 w-full rounded-lg border-2 border-ink px-4 text-center text-base placeholder:text-muted"
      />
    </>
  );
}

/** Último paso de la recuperación: fija la clave nueva con el token del código verificado. */
export default function ChangePasswordPage() {
  const navigate = useNavigate();
  const { notify } = useToast();
  const resetToken = useLocation().state?.resetToken;
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const { pending, error, submit } = useFormSubmit(async () => {
    if (!isStrongPassword(password)) {
      throw new FormError('La contraseña debe tener al menos 8 caracteres, con mayúsculas y minúsculas.');
    }
    if (password !== confirmation) throw new FormError('Las contraseñas no coinciden.');
    await changePassword({ reset_token: resetToken, password });
    notify('Tu contraseña se actualizó. Ingresa con la nueva.');
    navigate('/admin/login', { replace: true });
  });

  if (!resetToken) return <Navigate to="/admin/recuperar" replace />;

  return (
    <AuthLayout title="Cambia tu contraseña">
      <p className="mt-2 max-w-[350px] text-base leading-snug">
        Crea una contraseña de al menos 8 caracteres, combinando mayúsculas y minúsculas.
      </p>
      <form onSubmit={submit} className="mt-6 flex w-full max-w-[309px] flex-col items-center gap-[21px]">
        <PasswordInput label="Nueva contraseña" value={password} onChange={setPassword} />
        <PasswordInput label="Confirmar contraseña" value={confirmation} onChange={setConfirmation} />
        <FormAlert message={error} className="-my-2" />
        <RecoveryButton pending={pending} pendingLabel="Guardando…">
          Cambiar contraseña
        </RecoveryButton>
      </form>
    </AuthLayout>
  );
}
