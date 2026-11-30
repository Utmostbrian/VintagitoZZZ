import logger from '../config/logger.js';
import PrediccionService from '../services/PrediccionService.js';

/** Entrenamiento semanal: si falla, el error sube para que el lock quede en estado failed. */
export async function entrenarPrediccion() {
  const forecast = await PrediccionService.entrenar();
  logger.info({ job: 'entrenarPrediccion', origen: forecast.origen, semanas: forecast.semanas_usadas }, 'Predicción entrenada');
}
