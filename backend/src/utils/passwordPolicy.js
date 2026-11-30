import { isStrongPassword, PASSWORD_POLICY_MESSAGE } from '@vintagitozzz/database';
import { AppError } from './AppError.js';

export function assertStrongPassword(password) {
  if (!isStrongPassword(password)) {
    throw new AppError(422, 'CLAVE_DEBIL', PASSWORD_POLICY_MESSAGE);
  }
}
