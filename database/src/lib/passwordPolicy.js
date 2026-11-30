// Sin dependencias: el panel la importa por @vintagitozzz/database/password-policy.
export const MIN_PASSWORD_LENGTH = 12;

/** Largo mínimo con mayúsculas y minúsculas (TRD §5). */
export const isStrongPassword = (password) =>
  password.length >= MIN_PASSWORD_LENGTH && /[a-z]/.test(password) && /[A-Z]/.test(password);
