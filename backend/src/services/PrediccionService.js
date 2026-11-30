import { Order, Forecast, SOLD_ORDER_STATES } from '@vintagitozzz/database';
import config from '../config/env.js';
import { AppError } from '../utils/AppError.js';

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

  async entrenar() {
    if (!config.FEATURE_PREDICCION) {
      throw AppError.serviceUnavailable('La funcion de prediccion esta desactivada por configuracion');
    }

    // Agrupacion semanal de pedidos pagados para alimentar el modelo
    const historialSemanal = await Order.aggregate([
      { $match: { estado_flujo: { $in: SOLD_ORDER_STATES } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: {
            semana: { $dateToString: { format: '%Y-W%V', date: '$fecha_pago' } },
            product_id: '$items.product_id',
          },
          ventas: { $sum: 1 },
        },
      },
    ]);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), config.AI_TIMEOUT_MS);

    try {
      const respuesta = await fetch(`${config.IA_SERVICE_URL}/forecast`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ datos_historicos: historialSemanal }),
        signal: controller.signal,
      });

      if (!respuesta.ok) {
        throw new Error(`Microservicio de IA respondio con error: ${respuesta.statusText}`);
      }

      const resultado = await respuesta.json();

      const nuevoForecast = new Forecast({
        fecha_entrenamiento: new Date(),
        origen: resultado.origen || 'promedio_movil',
        semanas_usadas: resultado.semanas_usadas || 0,
        mae_modelo: resultado.mae_modelo || null,
        mae_referencia: resultado.mae_referencia || null,
        predicciones: resultado.predicciones || [],
      });

      await nuevoForecast.save();
      return nuevoForecast;
    } catch {
      throw AppError.serviceUnavailable(
        'El microservicio de IA no se encuentra disponible temporalmente',
      );
    } finally {
      clearTimeout(timeout);
    }
  }

  /**
   * Health check del microservicio externo de IA (TRD §4).
   */
  async verificarSalud() {
    if (!config.IA_SERVICE_URL) {
      return { disponible: false, motivo: 'IA_SERVICE_URL no configurada' };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), config.AI_TIMEOUT_MS);

    try {
      const respuesta = await fetch(`${config.IA_SERVICE_URL}/health`, {
        method: 'GET',
        signal: controller.signal,
      });

      if (!respuesta.ok) {
        return { disponible: false, status: respuesta.status, motivo: respuesta.statusText };
      }

      const info = await respuesta.json().catch(() => ({}));
      return { disponible: true, ...info };
    } catch (error) {
      return { disponible: false, motivo: error.message };
    } finally {
      clearTimeout(timeout);
    }
  }
}

export default new PrediccionService();
