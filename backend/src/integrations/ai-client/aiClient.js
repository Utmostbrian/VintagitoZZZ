import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { ServiceUnavailableError } from '../../errors/index.js';

export class AIClient {
  static async request(endpoint, method = 'POST', body = null) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), env.AI_TIMEOUT_MS);

    try {
      const url = `${env.IA_SERVICE_URL}${endpoint}`;
      const options = {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        signal: controller.signal
      };

      if (body) {
        options.body = JSON.stringify(body);
      }

      const res = await fetch(url, options);

      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(`Servicio de IA respondió con status ${res.status}: ${errorText}`);
      }

      return await res.json();
    } catch (error) {
      if (error.name === 'AbortError') {
        logger.error({ timeoutMs: env.AI_TIMEOUT_MS, endpoint }, 'Timeout al conectar con el microservicio de IA');
        throw new ServiceUnavailableError('El servicio de IA superó el tiempo máximo de respuesta (AI_TIMEOUT_MS=8000)');
      }
      logger.error({ error: error.message, endpoint }, 'Error de conexión con el microservicio de IA');
      throw new ServiceUnavailableError('Servicio de IA no disponible temporalmente');
    } finally {
      clearTimeout(timeout);
    }
  }

  static async health() {
    try {
      return await this.request('/health', 'GET');
    } catch (err) {
      return { status: 'down', error: err.message };
    }
  }

  static async forecast(historialVentas) {
    return this.request('/forecast', 'POST', { historial: historialVentas });
  }

  static async assistantPlan(mensaje, catalogoConsultas) {
    return this.request('/assistant/plan', 'POST', {
      mensaje,
      catalogo_consultas: catalogoConsultas
    });
  }

  static async assistantAnswer(mensaje, consulta, parametros, datos) {
    return this.request('/assistant/answer', 'POST', {
      mensaje,
      consulta,
      parametros,
      datos
    });
  }
}
