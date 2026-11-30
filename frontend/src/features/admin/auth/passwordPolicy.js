export const MIN_PASSWORD_LENGTH = 12;

export const WEAK_PASSWORD_MESSAGE = `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres, con mayúsculas y minúsculas.`;

/** Regla de la pantalla «Cambia tu contraseña»: largo mínimo, con mayúsculas y minúsculas. */
export const isStrongPassword = (password) =>
  password.length >= MIN_PASSWORD_LENGTH && /[a-z]/.test(password) && /[A-Z]/.test(password);
