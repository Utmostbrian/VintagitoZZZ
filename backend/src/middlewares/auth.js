import jwt from 'jsonwebtoken';
import config from '../config/env.js';

/**
 * Verifica el access token JWT del header Authorization: Bearer <token>.
 * Fija el algoritmo a HS256 para prevenir ataques alg:none.
 */
export function autenticar(req, res, next) {
  const cabecera = req.headers.authorization;

  if (!cabecera || !cabecera.startsWith('Bearer ')) {
    return res.status(401).json({
      error: {
        codigo: 'NO_AUTENTICADO',
        mensaje: 'Token de acceso requerido',
      },
    });
  }

  const token = cabecera.split(' ')[1];

  try {
    // Forzar HS256 para prevenir ataque alg:none
    const payload = jwt.verify(token, config.JWT_SECRET, {
      algorithms: ['HS256'],
    });

    req.usuario = {
      id: payload.id || payload.sub,
      email: payload.email,
      rol: payload.rol,
    };

    next();
  } catch (_err) {
    return res.status(401).json({
      error: {
        codigo: 'NO_AUTENTICADO',
        mensaje: 'Token invalido o expirado',
      },
    });
  }
}

/**
 * Verifica que el rol del usuario autenticado este entre los permitidos.
 * Debe usarse despues de autenticar.
 */
export function autorizar(...roles) {
  return (req, res, next) => {
    if (!req.usuario || !roles.includes(req.usuario.rol)) {
      return res.status(403).json({
        error: {
          codigo: 'PROHIBIDO',
          mensaje: 'No tiene permisos para realizar esta accion',
        },
      });
    }
    next();
  };
}
