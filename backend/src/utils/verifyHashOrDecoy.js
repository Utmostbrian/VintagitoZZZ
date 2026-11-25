import { randomBytes } from 'node:crypto';
import { hashPassword, verifyPassword } from '@vintagitozzz/database';

const DECOY_SECRET_BYTES = 32;

let decoyHashPromise;
const decoyHash = () => (decoyHashPromise ??= hashPassword(randomBytes(DECOY_SECRET_BYTES).toString('hex')));

/**
 * Sin hash que comparar (correo inexistente o sin código pendiente) se paga igual un argon2.verify contra
 * un señuelo, para que el tiempo de respuesta no delate si la cuenta existe.
 */
export const verifyHashOrDecoy = async (hash, plain) => verifyPassword(hash ?? (await decoyHash()), plain);
