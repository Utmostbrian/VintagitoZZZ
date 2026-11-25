import { AppError } from '../utils/AppError.js';
import { verifyAccessToken } from '../utils/jwt.js';

/** Exige un token de acceso Bearer vigente y deja `req.user = { id, rol }`. */
export function authenticate(req, _res, next) {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  const payload = scheme === 'Bearer' ? verifyAccessToken(token) : null;
  if (!payload) return next(AppError.unauthorized());
  req.user = { id: payload.sub, rol: payload.rol };
  next();
}

/** Va después de authenticate: deja pasar solo a los roles indicados. */
export function authorize(...roles) {
  return (req, _res, next) => next(roles.includes(req.user?.rol) ? undefined : AppError.forbidden());
}
