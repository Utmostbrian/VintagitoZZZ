import { AppError } from '../utils/AppError.js';

/** Valida y normaliza el cuerpo con un esquema de zod; los errores llegan a errorHandler. */
export function validate(schema) {
  return (req, _res, next) => {
    req.body = schema.parse(req.body);
    next();
  };
}

function hasOperatorKey(value) {
  if (value === null || typeof value !== 'object') return false;
  if (Array.isArray(value)) return value.some(hasOperatorKey);
  return Object.entries(value).some(([key, nested]) => key.startsWith('$') || hasOperatorKey(nested));
}

// Las consultas se arman con datos del cliente: una clave $ (p. ej. {"$ne": null}) cambiaría el filtro.
export function rejectNoSqlOperators(req, _res, next) {
  if (hasOperatorKey(req.body) || hasOperatorKey(req.query)) {
    return next(AppError.badRequest('La solicitud contiene caracteres no permitidos'));
  }
  next();
}
