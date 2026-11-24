import { useState } from 'react';
import { useNavigate } from 'react-router';
import { requestPasswordReset } from '@/services/authService';
import { AuthLayout, FormAlert, RecoveryButton } from './AuthLayout';
import { IconField } from './IconField';
import { useFormSubmit } from './useFormSubmit';

/** Primer paso de la recuperación: pide el correo y envía el código de verificación. */
export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const { pending, error, submit } = useFormSubmit(async () => {
    await requestPasswordReset(email);
    navigate('/admin/recuperar/codigo', { state: { email } });
  });

  return (
    <AuthLayout title="Olvidaste tu contraseña" titleWeight="font-bold">
      <p className="mt-[24px] max-w-[310px] text-base leading-snug">
        Ingresa tu correo electrónico y recibe un código para restablecer tu contraseña.
      </p>
      <form onSubmit={submit} className="mt-[35px] flex w-full max-w-[309px] flex-col items-center">
        <IconField
          label="Correo electrónico"
          icon="mail"
          tone="light"
          type="email"
          autoComplete="email"
          required
          className="w-full"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <FormAlert message={error} className="mt-[24px]" />
        <RecoveryButton pending={pending} pendingLabel="Enviando…" labelSize="text-base">
          Enviar código
        </RecoveryButton>
      </form>
    </AuthLayout>
  );
}
