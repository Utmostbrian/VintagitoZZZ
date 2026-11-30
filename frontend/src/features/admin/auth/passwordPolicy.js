import { MIN_PASSWORD_LENGTH } from '@vintagitozzz/database/password-policy';

export { isStrongPassword, MIN_PASSWORD_LENGTH } from '@vintagitozzz/database/password-policy';

export const WEAK_PASSWORD_MESSAGE = `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres, con mayúsculas y minúsculas.`;
