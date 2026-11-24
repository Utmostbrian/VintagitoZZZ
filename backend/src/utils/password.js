import bcrypt from 'bcryptjs';
import crypto from 'crypto';

const SALT_ROUNDS = 12;

export async function hashPassword(plainText) {
  return bcrypt.hash(plainText, SALT_ROUNDS);
}

export async function comparePassword(plainText, hash) {
  return bcrypt.compare(plainText, hash);
}

// Alias para compatibilidad con código que use verifyPassword(hash, plain) o verifyPassword(plain, hash)
export async function verifyPassword(hashOrPlain, plainOrHash) {
  // Detecta cuál es el hash (empieza con $2a$, $2b$ o similar de bcrypt)
  if (typeof hashOrPlain === 'string' && hashOrPlain.startsWith('$2')) {
    return bcrypt.compare(plainOrHash, hashOrPlain);
  }
  return bcrypt.compare(hashOrPlain, plainOrHash);
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}
