import mongoose from 'mongoose';
import { ZodError } from 'zod';
import logger from '../config/logger.js';
import { AppError } from '../utils/AppError.js';

const DUPLICATE_KEY = 11000;

const toDetails = (issues) => issues.map(({ path, message }) => ({ campo: path, mensaje: message }));

function zodToAppError(error) {
  const details = toDetails(error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })));
  return AppError.unprocessable(details[0]?.mensaje ?? 'Los datos enviados no son válidos', details);
}

const mongooseValidationToAppError = (error) =>
  AppError.unprocessable('Los datos enviados no son válidos', toDetails(Object.values(error.errors)));

// Traduce los errores de librerías al contrato; lo que no reconoce queda como error interno.
function toAppError(error) {
  if (error instanceof AppError) return error;
  if (error instanceof ZodError) return zodToAppError(error);
  if (error instanceof mongoose.Error.ValidationError) return mongooseValidationToAppError(error);
  if (error instanceof mongoose.Error.CastError) return AppError.badRequest(`Valor inválido para ${error.path}`);
  if (error.code === DUPLICATE_KEY) return AppError.conflict('Ya existe un registro con ese valor');
  if (error.code === 'LIMIT_FILE_SIZE') return AppError.tooLarge();
  if (typeof error.code === 'string' && error.code.startsWith('LIMIT_')) return AppError.badRequest('Archivo inesperado o demasiados archivos');
  if (error.type === 'entity.parse.failed') return AppError.badRequest('El cuerpo de la solicitud no es JSON válido');
  if (error.type === 'entity.too.large') return new AppError(413, 'CUERPO_GRANDE', 'El cuerpo de la solicitud es demasiado grande');
  return null;
}

const errorBody = ({ code, message, details }) => ({
  error: { codigo: code, mensaje: message, ...(details && { detalles: details }) },
});

export function errorHandler(error, req, res, _next) {
  const appError = toAppError(error);
  if (appError) return res.status(appError.status).json(errorBody(appError));
  (req.log ?? logger).error({ err: error }, 'Error interno no controlado');
  return res.status(500).json(errorBody({ code: 'ERROR_INTERNO', message: 'Error interno del servidor' }));
}
