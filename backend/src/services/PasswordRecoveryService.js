import { randomInt } from 'node:crypto';
import { hashPassword, PasswordReset, User } from '@vintagitozzz/database';
import config from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { signResetToken, verifyResetToken } from '../utils/jwt.js';
import { assertStrongPassword } from '../utils/passwordPolicy.js';
import { MINUTE_MS } from '../utils/time.js';
import { verifyHashOrDecoy } from '../utils/verifyHashOrDecoy.js';
import { revokeAllSessions } from './AuthService.js';
import { sendMail } from './mailService.js';

const CODE_DIGITS = 6;

const invalidCode = () => new AppError(401, 'CODIGO_INVALIDO', 'El código no es válido o venció');
const invalidToken = () => new AppError(401, 'TOKEN_INVALIDO', 'El enlace de recuperación no es válido o venció');

const generateCode = () => String(randomInt(10 ** CODE_DIGITS)).padStart(CODE_DIGITS, '0');

/** Envía un código de un solo uso; el anterior que siguiera pendiente deja de servir. */
export async function requestCode(email) {
  const user = await User.findOne({ email, activo: true });
  if (!user) return;
  const now = new Date();
  await PasswordReset.updateMany({ user_id: user._id, usado_en: null }, { usado_en: now });
  const code = generateCode();
  await PasswordReset.create({
    user_id: user._id,
    codigo_hash: await hashPassword(code),
    expira_en: new Date(now.getTime() + config.RESET_CODE_TTL_MIN * MINUTE_MS),
  });
  await sendMail({
    to: user.email,
    subject: 'Código para restablecer tu contraseña',
    text: `Tu código es ${code}. Vence en ${config.RESET_CODE_TTL_MIN} minutos. Si no lo pediste, ignora este correo.`,
  });
}

/** Cambia un código correcto por un token corto que autoriza un único cambio de contraseña. */
export async function verifyCode({ email, codigo }) {
  const user = await User.findOne({ email, activo: true });
  // El intento se descuenta antes de comparar: con lectura y $inc separados, las peticiones en paralelo
  // pasaban todas el filtro y superaban RESET_CODE_MAX_INTENTOS.
  const reset = user && await PasswordReset.findOneAndUpdate(
    {
      user_id: user._id,
      usado_en: null,
      expira_en: { $gt: new Date() },
      intentos: { $lt: config.RESET_CODE_MAX_INTENTOS },
    },
    { $inc: { intentos: 1 } },
    { sort: { createdAt: -1 } },
  );
  const codeMatches = await verifyHashOrDecoy(reset?.codigo_hash, codigo);
  if (!reset || !codeMatches) throw invalidCode();
  return { reset_token: signResetToken({ userId: user.id, resetId: reset.id }) };
}

export async function changePassword({ reset_token: resetToken, password }) {
  const payload = verifyResetToken(resetToken);
  if (!payload) throw invalidToken();
  assertStrongPassword(password);
  // Marcar el código como usado en la misma operación que lo busca impide canjear el token dos veces.
  const reset = await PasswordReset.findOneAndUpdate(
    { _id: payload.jti, user_id: payload.sub, usado_en: null },
    { usado_en: new Date() },
  );
  if (!reset) throw invalidToken();
  await User.updateOne({ _id: payload.sub }, { password_hash: await hashPassword(password) });
  await revokeAllSessions(payload.sub);
}
