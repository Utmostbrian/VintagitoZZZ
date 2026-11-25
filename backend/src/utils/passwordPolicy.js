import { MIN_PASSWORD_LENGTH } from '@vintagitozzz/database';
import { AppError } from './AppError.js';

// La misma regla que frontend/src/features/admin/auth/passwordPolicy.js, con el mínimo de la base.
const isStrongPassword = (password) =>
  password.length >= MIN_PASSWORD_LENGTH && /[a-z]/.test(password) && /[A-Z]/.test(password);

export function assertStrongPassword(password) {
  if (!isStrongPassword(password)) {
    throw new AppError(
      422,
      'CLAVE_DEBIL',
      `La contraseña necesita al menos ${MIN_PASSWORD_LENGTH} caracteres, una mayúscula y una minúscula`,
    );
  }
}
