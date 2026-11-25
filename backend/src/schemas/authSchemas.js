import { z } from 'zod';

const MAX_PASSWORD_LENGTH = 128;
const MAX_EMAIL_LENGTH = 254;
const MAX_NAME_LENGTH = 120;
const RESET_CODE_PATTERN = /^\d{6}$/;

const email = z.string({ error: 'El correo es obligatorio' })
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'Ingresa un correo válido' }).max(MAX_EMAIL_LENGTH));

const password = z.string({ error: 'La contraseña es obligatoria' })
  .min(1, { error: 'La contraseña es obligatoria' })
  .max(MAX_PASSWORD_LENGTH);

export const loginSchema = z.strictObject({ email, password });

export const recoveryRequestSchema = z.strictObject({ email });

export const recoveryVerifySchema = z.strictObject({
  email,
  codigo: z.string({ error: 'El código es obligatorio' }).regex(RESET_CODE_PATTERN, { error: 'El código tiene 6 dígitos' }),
});

export const recoveryChangeSchema = z.strictObject({
  reset_token: z.string({ error: 'Falta el token de recuperación' }).min(1),
  password,
});

export const profileSchema = z.strictObject({
  nombre: z.string().trim().min(1, { error: 'El nombre es obligatorio' }).max(MAX_NAME_LENGTH).optional(),
  email: email.optional(),
  password_actual: password.optional(),
  password_nueva: password.optional(),
}).refine((body) => body.nombre !== undefined || body.email !== undefined || body.password_nueva !== undefined, {
  error: 'No hay cambios para guardar',
});
