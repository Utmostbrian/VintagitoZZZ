import { FORECAST_ORIGINS, Forecast } from '@vintagitozzz/database';
import { z } from 'zod';
import config from '../config/env.js';
import { objectId } from '../schemas/common.js';
import { AppError } from '../utils/AppError.js';
import { AI_ROUTES, aiUnavailable, postToAiService } from './aiServiceClient.js';
import { buildForecastDataset } from './forecastDataset.js';

const nullableMetric = z.number().nonnegative().nullable();

const forecastResponseSchema = z.object({
  origen: z.enum(FORECAST_ORIGINS),
  semanas_usadas: z.number().int().nonnegative(),
  mae_modelo: nullableMetric,
  mae_referencia: nullableMetric,
  predicciones: z.array(z.object({
    estilo_id: objectId(),
    tipo_id: objectId(),
    semana: z.iso.date(),
    esperado: z.number().nonnegative(),
    minimo: z.number().nonnegative(),
    maximo: z.number().nonnegative(),
  })),
});

class PrediccionService {
  async consultar() {
    const ultimo = await Forecast.findOne()
      .sort({ fecha_entrenamiento: -1 })
      .populate('predicciones.estilo_id', 'nombre slug')
      .populate('predicciones.tipo_id', 'nombre slug')
      .lean();

    if (!ultimo) {
      return {
        mensaje: 'Aun no existen predicciones calculadas. Requiere entrenamiento.',
        predicciones: [],
      };
    }

    return ultimo;
  }

  /** Envía el dataset semanal al servicio de IA y guarda la predicción que devuelve (TRD §4.4). */
  async entrenar({ requestId } = {}) {
    if (!config.FEATURE_PREDICCION) throw aiUnavailable('desactivada');

    const filas = await buildForecastDataset();
    if (!filas.length) {
      throw AppError.unprocessable('Todavía no hay ventas ni prendas publicadas para entrenar la predicción');
    }

    const response = await postToAiService(
      AI_ROUTES.forecast,
      { horizonte_semanas: config.FORECAST_HORIZON_WEEKS, filas },
      { requestId },
    );
    const parsed = forecastResponseSchema.safeParse(response);
    if (!parsed.success) throw aiUnavailable('respuesta_invalida');

    return Forecast.create({ fecha_entrenamiento: new Date(), ...parsed.data });
  }
}

export default new PrediccionService();
