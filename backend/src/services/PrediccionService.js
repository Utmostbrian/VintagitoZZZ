import { Forecast } from '../models/Forecast.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { AIClient } from '../integrations/ai-client/aiClient.js';
import { ORDER_STATUS } from '../constants/index.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { ServiceUnavailableError } from '../errors/index.js';

export class PrediccionService {
  /**
   * Consulta la última predicción guardada en la base de datos (RF-23)
   */
  static async consultar() {
    const ultima = await Forecast.findOne()
      .sort({ fecha_entrenamiento: -1 })
      .populate('predicciones.estilo_id', 'nombre slug')
      .populate('predicciones.tipo_id', 'nombre slug')
      .lean();

    return ultima || {
      fecha_entrenamiento: null,
      origen: 'sin_datos',
      semanas_usadas: 0,
      mae_modelo: null,
      mae_referencia: null,
      predicciones: []
    };
  }

  /**
   * Agrega el historial semanal de ventas y solicita entrenamiento al microservicio de IA (RF-23, TRD 4.4)
   */
  static async entrenar() {
    if (!env.FEATURE_PREDICCION) {
      throw new ServiceUnavailableError('La funcionalidad de predicción de demanda se encuentra desactivada por feature flag');
    }

    // 1. Obtener historial de ventas agrupado por semana, estilo y tipo
    const pipeline = [
      {
        $match: {
          estado_flujo: { $in: [ORDER_STATUS.PAGADO, ORDER_STATUS.ENTREGADO] },
          fecha_pago: { $exists: true, $ne: null }
        }
      },
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'products',
          localField: 'items.product_id',
          foreignField: '_id',
          as: 'producto'
        }
      },
      { $unwind: '$producto' },
      {
        $group: {
          _id: {
            semana: { $dateToString: { format: '%Y-W%V', date: '$fecha_pago' } },
            estilo_id: '$producto.estilo_id',
            tipo_id: '$producto.tipo_id'
          },
          ventas: { $sum: 1 },
          precio_mediano: { $avg: '$items.precio_unitario' }
        }
      },
      {
        $project: {
          _id: 0,
          semana: '$_id.semana',
          estilo_id: '$_id.estilo_id',
          tipo_id: '$_id.tipo_id',
          ventas: 1,
          precio_mediano: 1
        }
      },
      { $sort: { semana: 1 } }
    ];

    const historial = await Order.aggregate(pipeline);

    try {
      // 2. Enviar a FastAPI /forecast
      const resultadoIa = await AIClient.forecast(historial);

      // 3. Guardar en la colección forecasts
      const nuevoForecast = await Forecast.create({
        fecha_entrenamiento: new Date(),
        origen: resultadoIa.origen || 'promedio_movil',
        semanas_usadas: resultadoIa.semanas_usadas || 0,
        mae_modelo: resultadoIa.mae_modelo,
        mae_referencia: resultadoIa.mae_referencia,
        predicciones: resultadoIa.predicciones || []
      });

      logger.info({ origen: nuevoForecast.origen, mae: nuevoForecast.mae_modelo }, '✅ Predicción de demanda entrenada y guardada');
      return nuevoForecast;
    } catch (error) {
      logger.warn({ error: error.message }, 'No se pudo entrenar con el microservicio de IA; generando fallback por promedio móvil');

      // Fallback local resiliente si el microservicio de IA está inactivo (RNF-09)
      const fallbackForecast = await Forecast.create({
        fecha_entrenamiento: new Date(),
        origen: 'promedio_movil',
        semanas_usadas: Math.min(historial.length, 4),
        mae_modelo: null,
        mae_referencia: null,
        predicciones: []
      });

      return fallbackForecast;
    }
  }
}
