import { ZodError } from 'zod';
import mongoose from 'mongoose';
import AppError from '../utils/AppError.js';
import config from '../config/env.js';

/**
 * Manejador global de errores.
 * Normaliza distintos tipos de error a un formato de respuesta uniforme.
 */
export function errorHandler(err, req, res, _next) {
  const logger = req.log || console;

  // Error personalizado de la aplicacion
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: {
        codigo: err.codigo,
        mensaje: err.message,
        ...(err.detalles && { detalles: err.detalles }),
      },
    });
  }

  // Error de validacion de Mongoose
  if (err instanceof mongoose.Error.ValidationError) {
    const detalles = Object.values(err.errors).map((e) => ({
      campo: e.path,
      mensaje: e.message,
    }));

    return res.status(422).json({
      error: {
        codigo: 'VALIDACION_FALLIDA',
        mensaje: 'Error de validacion en los datos',
        detalles,
      },
    });
  }

  // Error de cast de Mongoose (ej. ObjectId invalido)
  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({
      error: {
        codigo: 'SOLICITUD_INVALIDA',
        mensaje: `Valor invalido para ${err.path}: ${err.value}`,
      },
    });
  }

  // Error de validacion de Zod
  if (err instanceof ZodError) {
    const detalles = err.issues.map((issue) => ({
      campo: issue.path.join('.'),
      mensaje: issue.message,
    }));

    return res.status(422).json({
      error: {
        codigo: 'VALIDACION_FALLIDA',
        mensaje: 'Los datos enviados no son validos',
        detalles,
      },
    });
  }

  // Errores de JWT
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError' || err.name === 'NotBeforeError') {
    return res.status(401).json({
      error: {
        codigo: 'NO_AUTENTICADO',
        mensaje: 'Token invalido o expirado',
      },
    });
  }

  // Error de Multer (tamano de archivo excedido)
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      error: {
        codigo: 'ARCHIVO_MUY_GRANDE',
        mensaje: 'El archivo excede el tamano maximo permitido',
      },
    });
  }

  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    return res.status(400).json({
      error: {
        codigo: 'SOLICITUD_INVALIDA',
        mensaje: 'Campo de archivo inesperado o demasiados archivos',
      },
    });
  }

  // Codigo duplicado de MongoDB
  if (err.code === 11000) {
    const campo = Object.keys(err.keyPattern || {})[0] || 'campo';
    return res.status(409).json({
      error: {
        codigo: 'CONFLICTO',
        mensaje: `Ya existe un registro con ese valor de ${campo}`,
      },
    });
  }

  // Error no controlado
  logger.error({ err, requestId: req.id }, 'Error interno no controlado');

  const esProduccion = config.NODE_ENV === 'production';

  return res.status(500).json({
    error: {
      codigo: 'ERROR_INTERNO',
      mensaje: 'Error interno del servidor',
      ...(!esProduccion && { detalles: err.message, stack: err.stack }),
    },
  });
}
