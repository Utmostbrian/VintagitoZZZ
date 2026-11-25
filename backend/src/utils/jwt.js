import jwt from 'jsonwebtoken';
import config from '../config/env.js';

// Fijar el algoritmo impide que un token con alg:none o RS256 pase la verificación.
const ALGORITHM = 'HS256';
const TOKEN_TYPES = { access: 'access', passwordReset: 'password_reset' };

const sign = (payload, expiresIn) => jwt.sign(payload, config.JWT_SECRET, { algorithm: ALGORITHM, expiresIn });

/** Devuelve el payload si la firma, la vigencia y el tipo son válidos; si no, null. */
function verify(token, type) {
  try {
    const payload = jwt.verify(token, config.JWT_SECRET, { algorithms: [ALGORITHM] });
    return payload.type === type ? payload : null;
  } catch {
    return null;
  }
}

export const signAccessToken = ({ id, rol }) => sign({ sub: id, rol, type: TOKEN_TYPES.access }, config.JWT_ACCESS_TTL);

export const verifyAccessToken = (token) => verify(token, TOKEN_TYPES.access);

export const signResetToken = ({ userId, resetId }) =>
  sign({ sub: userId, jti: resetId, type: TOKEN_TYPES.passwordReset }, `${config.RESET_CODE_TTL_MIN}m`);

export const verifyResetToken = (token) => verify(token, TOKEN_TYPES.passwordReset);
