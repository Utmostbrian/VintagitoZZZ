import { verifyToken } from '../utils/jwt.js';
import { User } from '../models/User.js';
import { UnauthorizedError, ForbiddenError } from '../errors/index.js';
import { ROLES } from '../constants/index.js';

export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Encabezado de autorización ausente o con formato inválido');
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);

    const user = await User.findById(decoded.id).select('-password_hash');
    if (!user || !user.activo) {
      throw new UnauthorizedError('El usuario asociado al token no existe o ha sido desactivado');
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.rol !== ROLES.ADMIN) {
    return next(new ForbiddenError('Esta acción requiere privilegios de Administrador'));
  }
  next();
}

export function requireCuradorOrAdmin(req, res, next) {
  if (!req.user || (req.user.rol !== ROLES.ADMIN && req.user.rol !== ROLES.CURADOR)) {
    return next(new ForbiddenError('Acceso restringido a Administrador o Curador'));
  }
  next();
}
