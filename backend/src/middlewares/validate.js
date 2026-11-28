import { AppError } from '../utils/AppError.js';

/**
 * Valida y normaliza el origen indicado (body, query, params) con un esquema de zod;
 * los errores llegan a errorHandler.
 */
export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    try {
      const parsed = schema.parse(req[source]);
      if (source === 'body') {
        req.body = parsed;
      } else if (req[source] && typeof req[source] === 'object') {
        Object.assign(req[source], parsed);
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

export function validateParams(schema) {
  return validate(schema, 'params');
}

export function validateQuery(schema) {
  return validate(schema, 'query');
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
