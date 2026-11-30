import { isStrongPassword, MIN_PASSWORD_LENGTH } from '@vintagitozzz/database';
import { AppError } from './AppError.js';

export function assertStrongPassword(password) {
  if (!isStrongPassword(password)) {
    throw new AppError(
      422,
      'CLAVE_DEBIL',
      `La contraseña necesita al menos ${MIN_PASSWORD_LENGTH} caracteres, una mayúscula y una minúscula`,
    );
  }
}
