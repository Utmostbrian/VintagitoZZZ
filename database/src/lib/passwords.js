import { createHash } from 'node:crypto';
import argon2 from 'argon2';

// Aquí y no en el Core API para que el seed, el primer administrador y AuthService usen el mismo hash.
const ARGON2_OPTIONS = { type: argon2.argon2id };

export const MIN_PASSWORD_LENGTH = 12;

/** argon2id para contraseñas y códigos de recuperación de 6 dígitos (TRD §5). */
export const hashPassword = (plain) => argon2.hash(plain, ARGON2_OPTIONS);

export async function verifyPassword(hash, plain) {
  try {
    return await argon2.verify(hash, plain);
  } catch {
    return false;
  }
}

/** SHA-256 del refresh token: debe ser determinista para buscarlo por índice único. */
export const hashToken = (token) => createHash('sha256').update(token).digest('hex');
