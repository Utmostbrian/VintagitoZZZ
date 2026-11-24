import { AIClient } from '../integrations/ai-client/aiClient.js';
import { ReporteService } from './ReporteService.js';
import { PrediccionService } from './PrediccionService.js';
import { Order } from '../models/Order.js';
import { ASSISTANT_QUERIES } from '../constants/index.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

export class AsistenteService {
  /**
   * Responde preguntas de negocio en lenguaje natural ejecutando consultas cerradas (RF-24, TRD 4.4)
   */
  static async responder(mensaje) {
    if (!env.FEATURE_ASISTENTE) {
      return {
        respuesta: 'El asistente de inteligencia artificial está temporalmente desactivado.',
        consulta: null,
        parametros: null,
        datos: null,
        reporte_url: '/admin/finanzas'
      };
    }

    try {
      // Paso 1: Enviar pregunta y catálogo cerrado a POST /assistant/plan del microservicio FastAPI
      let plan;
      try {
        plan = await AIClient.assistantPlan(mensaje, ASSISTANT_QUERIES);
      } catch (err) {
        logger.warn({ error: err.message }, 'Fallo en llamada a /assistant/plan; usando fallback de coincidencia por palabras clave');
        plan = this.fallbackPlan(mensaje);
      }

      const { consulta, parametros = {} } = plan || {};

      // Paso 2: Validar si la consulta está dentro del catálogo cerrado
      if (!consulta || !ASSISTANT_QUERIES.includes(consulta)) {
        return {
          respuesta: 'Solo puedo responder preguntas sobre ventas, ganancias, inventario, antigüedad, pedidos, sell-through y predicciones del negocio. Por favor reformule su consulta con alguno de estos temas.',
          consulta: 'fuera_de_catalogo',
          parametros: {},
          datos: null,
          consultas_disponibles: ASSISTANT_QUERIES,
          reporte_url: '/admin/finanzas'
        };
      }

      // Paso 3: Ejecutar la consulta en MongoDB Atlas usando ReporteService
      const datosCalculados = await this.ejecutarConsulta(consulta, parametros);

      // Paso 4: Redactar respuesta en lenguaje natural enviando únicamente agregados numéricos a /assistant/answer
      let respuestaTexto = '';
      try {
        const respuestaIa = await AIClient.assistantAnswer(mensaje, consulta, parametros, datosCalculados);
        respuestaTexto = respuestaIa.respuesta;
      } catch (err) {
        // Fallback si falla la redacción por LLM
        respuestaTexto = this.generarTextoFallback(consulta, datosCalculados);
      }

      return {
        respuesta: respuestaTexto,
        consulta,
        parametros,
        datos: datosCalculados,
        reporte_url: this.obtenerUrlReporte(consulta)
      };
    } catch (error) {
      logger.error({ error: error.message }, 'Error al procesar consulta del asistente');
      return {
        respuesta: 'El servicio de IA no se encuentra disponible en este momento. Puede consultar la información directamente en la sección de reportes.',
        consulta: null,
        parametros: null,
        datos: null,
        reporte_url: '/admin/finanzas'
      };
    }
  }

  /**
   * Ejecuta la consulta correspondiente del catálogo cerrado de 11 consultas
   */
  static async ejecutarConsulta(consulta, params = {}) {
    switch (consulta) {
      case 'ventas_periodo':
        return ReporteService.reporteVentas(params);
      case 'ganancia_periodo':
        return ReporteService.reporteGanancia(params);
      case 'inventario_estado':
        return ReporteService.reporteInventario(params);
      case 'inventario_antiguedad':
        return ReporteService.reporteAntiguedad(params);
      case 'mas_vendidos':
        return ReporteService.reporteVentas({ ...params, agrupar: 'mes' });
      case 'sell_through':
        return ReporteService.reporteSellThrough(params);
      case 'dias_hasta_venta':
        return ReporteService.reporteDiasHastaVenta(params);
      case 'clientes_segmento':
        return ReporteService.reporteSegmentos();
      case 'pedidos_estado': {
        const estado = params.estado || 'pendiente';
        const conteo = await Order.countDocuments({ estado_flujo: estado });
        return { estado, pedidos_conteo: conteo };
      }
      case 'kpi_resumen':
        return ReporteService.resumenKpi(params.periodo || '30d');
      case 'prediccion_demanda':
        return PrediccionService.consultar();
      default:
        return null;
    }
  }

  static obtenerUrlReporte(consulta) {
    if (consulta.includes('inventario') || consulta.includes('prediccion')) {
      return '/admin/inventario';
    }
    return '/admin/finanzas';
  }

  static fallbackPlan(mensaje = '') {
    const m = mensaje.toLowerCase();
    if (m.includes('venta') || m.includes('vendido') || m.includes('ingreso')) {
      return { consulta: 'ventas_periodo', parametros: {} };
    }
    if (m.includes('ganancia') || m.includes('utilidad') || m.includes('margen')) {
      return { consulta: 'ganancia_periodo', parametros: {} };
    }
    if (m.includes('inventario') || m.includes('stock') || m.includes('disponible')) {
      return { consulta: 'inventario_estado', parametros: {} };
    }
    if (m.includes('antiguo') || m.includes('antigüedad') || m.includes('60 dias')) {
      return { consulta: 'inventario_antiguedad', parametros: {} };
    }
    if (m.includes('sell through') || m.includes('rotacion')) {
      return { consulta: 'sell_through', parametros: {} };
    }
    if (m.includes('prediccion') || m.includes('demanda') || m.includes('traer') || m.includes('comprar')) {
      return { consulta: 'prediccion_demanda', parametros: {} };
    }
    if (m.includes('kpi') || m.includes('resumen') || m.includes('dashboard')) {
      return { consulta: 'kpi_resumen', parametros: { periodo: '30d' } };
    }
    return { consulta: 'kpi_resumen', parametros: { periodo: '30d' } };
  }

  static generarTextoFallback(consulta, datos) {
    if (consulta === 'ventas_periodo') {
      return `Las ventas registradas suman un total de Bs ${datos.total_monto || 0} con ${datos.total_prendas || 0} prendas vendidas.`;
    }
    if (consulta === 'ganancia_periodo') {
      return `La ganancia neta estimada es de Bs ${datos.ganancia_neta || 0} con un margen del ${datos.margen_porcentaje || 0}%.`;
    }
    if (consulta === 'inventario_estado') {
      return `Actualmente hay ${datos.disponibles || 0} prendas disponibles, ${datos.reservadas || 0} reservadas y ${datos.vendidas || 0} vendidas.`;
    }
    if (consulta === 'kpi_resumen') {
      return `Resumen de KPIs: Ventas de Bs ${datos.kpis?.ventas_totales?.valor || 0}, Ganancia de Bs ${datos.kpis?.ganancia_neta?.valor || 0}, y ${datos.kpis?.prendas_disponibles?.valor || 0} prendas disponibles.`;
    }
    return `Se obtuvieron los datos correspondientes a la consulta ${consulta}. Puede verificar el detalle numérico en la tabla adjunta.`;
  }
}
