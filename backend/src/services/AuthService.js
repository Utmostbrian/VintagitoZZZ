import { randomBytes } from 'node:crypto';
import { hashPassword, hashToken, RefreshToken, User, verifyPassword } from '@vintagitozzz/database';
import { Types } from 'mongoose';
import config from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { signAccessToken } from '../utils/jwt.js';
import { assertStrongPassword } from '../utils/passwordPolicy.js';
import { DAY_MS } from '../utils/time.js';
import { verifyHashOrDecoy } from '../utils/verifyHashOrDecoy.js';

const REFRESH_TOKEN_BYTES = 32;

const invalidCredentials = () => new AppError(401, 'CREDENCIALES_INVALIDAS', 'Correo o contraseña incorrectos');

const publicUser = (user) => ({ id: user.id, nombre: user.nombre, email: user.email, rol: user.rol });

async function issueSession(user, tokenId = new Types.ObjectId()) {
  const refreshToken = randomBytes(REFRESH_TOKEN_BYTES).toString('base64url');
  await RefreshToken.create({
    _id: tokenId,
    user_id: user._id,
    token_hash: hashToken(refreshToken),
    expira_en: new Date(Date.now() + config.REFRESH_TOKEN_TTL_DAYS * DAY_MS),
  });
  return { accessToken: signAccessToken(publicUser(user)), refreshToken, user: publicUser(user) };
}

export const revokeAllSessions = (userId) =>
  RefreshToken.updateMany({ user_id: userId, revocado_en: null }, { revocado_en: new Date() });

export async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+password_hash');
  const passwordMatches = await verifyHashOrDecoy(user?.password_hash, password);
  if (!user || !passwordMatches || !user.activo) throw invalidCredentials();
  return issueSession(user);
}

// Rotación: el token presentado se revoca al usarse. Si llega uno ya rotado, alguien lo copió y se cierran
// todas las sesiones del usuario (TRD §4, /api/auth/refresh). Dentro de REFRESH_REUSE_GRACE_MS el reuso es
// otra pestaña o un efecto doble de React con la misma cookie: se rechaza sin cerrar la sesión que ganó la
// rotación. Uno revocado por logout o por cambio de contraseña no tiene reemplazo: solo se rechaza.
export async function refresh(refreshToken) {
  if (typeof refreshToken !== 'string') throw AppError.unauthorized();
  const tokenHash = hashToken(refreshToken);
  const nextTokenId = new Types.ObjectId();
  const now = new Date();
  const current = await RefreshToken.findOneAndUpdate(
    { token_hash: tokenHash, revocado_en: null, expira_en: { $gt: now } },
    { revocado_en: now, reemplazado_por: nextTokenId },
  );
  if (!current) {
    const reused = await RefreshToken.findOne({ token_hash: tokenHash, reemplazado_por: { $ne: null } });
    if (reused && now - reused.revocado_en > config.REFRESH_REUSE_GRACE_MS) await revokeAllSessions(reused.user_id);
    throw AppError.unauthorized();
  }
  const user = await User.findById(current.user_id);
  if (!user?.activo) throw AppError.unauthorized();
  return issueSession(user, nextTokenId);
}

export async function logout(refreshToken) {
  if (typeof refreshToken !== 'string') return;
  await RefreshToken.updateOne({ token_hash: hashToken(refreshToken), revocado_en: null }, { revocado_en: new Date() });
}

/**
 * Cambiar el correo o la contraseña exige la contraseña actual; el nombre no. Una contraseña nueva cierra
 * todas las sesiones, como la recuperación, y devuelve un refresh token nuevo para la que hizo el cambio.
 */
export async function updateProfile(userId, changes) {
  const { nombre, email, password_actual: currentPassword, password_nueva: newPassword } = changes;
  const user = await User.findById(userId).select('+password_hash');
  if (!user?.activo) throw AppError.unauthorized();
  const changesCredentials = Boolean(newPassword) || (email !== undefined && email !== user.email);
  if (changesCredentials && !(await verifyPassword(user.password_hash, currentPassword ?? ''))) {
    throw new AppError(401, 'CLAVE_ACTUAL_INCORRECTA', 'La contraseña actual no es correcta');
  }
  if (newPassword) {
    assertStrongPassword(newPassword);
    user.password_hash = await hashPassword(newPassword);
  }
  if (nombre !== undefined) user.nombre = nombre;
  if (email !== undefined) user.email = email;
  await user.save();
  if (!newPassword) return { user: publicUser(user) };
  await revokeAllSessions(user._id);
  const { refreshToken } = await issueSession(user);
  return { user: publicUser(user), refreshToken };
}
