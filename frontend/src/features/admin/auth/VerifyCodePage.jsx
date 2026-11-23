import { useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useToast } from '@/components/ui/Toast';
import { requestPasswordReset, verifyResetCode } from '@/services/authService';
import { AuthLayout, FormAlert, RecoveryButton } from './AuthLayout';
import { FormError, useFormSubmit } from './useFormSubmit';

const CODE_LENGTH = 6;
const emptyCode = () => Array(CODE_LENGTH).fill('');

function CodeBoxes({ digits, onChange }) {
  const boxes = useRef([]);
  const focusBox = (index) => boxes.current[Math.min(index, CODE_LENGTH - 1)]?.focus();

  // Escribir en una casilla llena con el cursor junto a su dígito deja dos dígitos: el nuevo reemplaza al viejo.
  // Más de dos solo llegan al pegar y se reparten entre las casillas siguientes.
  const handleInput = (index, value) => {
    const numeric = value.replace(/\D/g, '');
    const entered = digits[index] && numeric.length === 2 ? numeric.replace(digits[index], '') : numeric;
    const typed = entered.slice(0, CODE_LENGTH - index).split('');
    const next = [...digits];
    if (typed.length === 0) next[index] = '';
    typed.forEach((digit, offset) => {
      next[index + offset] = digit;
    });
    onChange(next);
    if (typed.length > 0) focusBox(index + typed.length);
  };

  const handleKeyDown = (index, event) => {
    if (event.key === 'Backspace' && !digits[index] && index > 0) focusBox(index - 1);
  };

  return (
    <div className="mt-[26px] flex gap-2 sm:gap-[11px]">
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(element) => {
            boxes.current[index] = element;
          }}
          aria-label={`Dígito ${index + 1} de ${CODE_LENGTH}`}
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          value={digit}
          onFocus={(event) => event.target.select()}
          onChange={(event) => handleInput(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          className="h-[58px] w-11 rounded-lg border-2 border-ink text-center text-2xl sm:w-[52px]"
        />
      ))}
    </div>
  );
}

/** Segundo paso de la recuperación: seis casillas para el código y la opción de reenviarlo. */
export default function VerifyCodePage() {
  const navigate = useNavigate();
  const { notify } = useToast();
  const email = useLocation().state?.email;
  const [digits, setDigits] = useState(emptyCode);
  const verify = useFormSubmit(async () => {
    const codigo = digits.join('');
    if (codigo.length < CODE_LENGTH) throw new FormError('Ingresa los 6 dígitos del código.');
    const { reset_token: resetToken } = await verifyResetCode({ email, codigo });
    navigate('/admin/recuperar/nueva-clave', { state: { resetToken } });
  });
  const resend = useFormSubmit(async () => {
    await requestPasswordReset(email);
    setDigits(emptyCode());
    notify('Te enviamos un código nuevo.');
  });

  // El aviso muestra el resultado de la última acción, no un error viejo de la otra.
  const [lastAction, setLastAction] = useState('verify');
  const alertMessage = lastAction === 'verify' ? verify.error : resend.error;
  const runAction = (name, action) => (event) => {
    setLastAction(name);
    action.submit(event);
  };

  if (!email) return <Navigate to="/admin/recuperar" replace />;

  return (
    <AuthLayout title="Código de Verificación">
      <form onSubmit={runAction('verify', verify)} className="flex flex-col items-center">
        <CodeBoxes digits={digits} onChange={setDigits} />
        <FormAlert message={alertMessage} className="mt-2" />
        <RecoveryButton pending={verify.pending} pendingLabel="Verificando…">
          Verificar
        </RecoveryButton>
      </form>
      <p className="mt-1 text-base">
        ¿No te llegó el código?{' '}
        <button
          type="button"
          onClick={runAction('resend', resend)}
          disabled={resend.pending}
          className="min-h-11 font-semibold underline disabled:opacity-60"
        >
          Reenviar
        </button>
      </p>
    </AuthLayout>
  );
}
