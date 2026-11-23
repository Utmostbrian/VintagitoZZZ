const MIN_PASSWORD_LENGTH = 8;

/** Regla de la pantalla «Cambia tu contraseña»: al menos 8 caracteres, con mayúsculas y minúsculas. */
export const isStrongPassword = (password) =>
  password.length >= MIN_PASSWORD_LENGTH && /[a-z]/.test(password) && /[A-Z]/.test(password);
