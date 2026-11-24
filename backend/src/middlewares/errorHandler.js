import { AppError } from '../errors/index.js';
import { logger } from '../config/logger.js';
import { env } from '../config/env.js';

export function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let codigo = err.codigo || 'ERROR_INTERNO';
  let mensaje = err.mensaje || err.message || 'Ha ocurrido un error inesperado en el servidor';
  let detalles = err.detalles || null;

  // Manejo de errores de Mongoose / MongoDB
  if (err.name === 'CastError') {
    statusCode = 422;
    codigo = 'ID_INVALIDO';
    mensaje = `Identificador inválido: ${err.value}`;
  } else if (err.code === 11000) {
    statusCode = 409;
    codigo = 'DUPLICADO';
    const campo = Object.keys(err.keyValue || {})[0] || 'recurso';
    mensaje = `Ya existe un registro con el valor especificado para "${campo}"`;
    detalles = err.keyValue;
  } else if (err.name === 'ValidationError' && !(err instanceof AppError)) {
    statusCode = 422;
    codigo = 'VALIDACION_FALLIDA';
    mensaje = 'Error de validación del esquema';
    detalles = err.errors ? Object.values(err.errors).map(e => ({ campo: e.path, mensaje: e.message })) : null;
  }

  // Registrar error con contexto (omitiendo PII)
  if (statusCode >= 500) {
    logger.error({
      requestId: req.id,
      path: req.originalUrl,
      method: req.method,
      error: err.message,
      stack: env.NODE_ENV === 'development' ? err.stack : undefined
    }, '❌ Error del servidor no controlado');
  } else {
    logger.warn({
      requestId: req.id,
      path: req.originalUrl,
      method: req.method,
      statusCode,
      codigo,
      mensaje
    }, '⚠️ Solicitud con error de cliente');
  }

  // Formato estricto según TRD v1.4
  res.status(statusCode).json({
    error: {
      codigo,
      mensaje,
      detalles
    }
  });
}
