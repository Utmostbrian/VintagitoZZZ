import config from '../config/env.js';
import ReporteService from './ReporteService.js';
import PrediccionService from './PrediccionService.js';
import { Order } from '../models/index.js';
import { AppError } from '../utils/AppError.js';
import logger from '../config/logger.js';

class AsistenteService {
  static CONSULTAS_PERMITIDAS = [
    'ventas_periodo',
    'ganancia_periodo',
    'inventario_estado',
    'inventario_antiguedad',
    'mas_vendidos',
    'sell_through',
    'dias_hasta_venta',
    'clientes_segmento',
    'pedidos_estado',
    'kpi_resumen',
    'prediccion_demanda',
  ];

  /**
   * Atiende las consultas del administrador mediante el flujo sincronico de 4 pasos.
   */
  async responder(mensaje) {
    if (!config.FEATURE_ASISTENTE) {
      throw AppError.serviceUnavailable('El asistente de IA esta temporalmente desactivado');
    }

    if (!mensaje || typeof mensaje !== 'string' || mensaje.trim().length === 0) {
      throw AppError.badRequest('El mensaje no puede estar vacio');
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), config.AI_TIMEOUT_MS);

    try {
      // 1. Paso 1: Planificacion de la consulta mediante el microservicio
      let plan;
      try {
        const respuestaPlan = await fetch(`${config.IA_SERVICE_URL}/assistant/plan`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pregunta: mensaje,
            consultas_disponibles: AsistenteService.CONSULTAS_PERMITIDAS,
          }),
          signal: controller.signal,
        });

        if (respuestaPlan.ok) {
          plan = await respuestaPlan.json();
        }
      } catch (_err) {
        logger.warn('Fallo comunicacion con microservicio de IA para /assistant/plan');
      }

      // Si el servicio de IA no responde o no reconoce la consulta, clasificador heuristico local de respaldo
      if (!plan || !AsistenteService.CONSULTAS_PERMITIDAS.includes(plan.consulta)) {
        plan = this._clasificarConsultaLocal(mensaje);
      }

      // 2. Paso 2 y 3: Validar y ejecutar la consulta en MongoDB Atlas a traves de ReporteService
      const datosAgregados = await this._ejecutarConsulta(plan.consulta, plan.parametros || {});

      // 3. Paso 4: Redaccion de la respuesta explicativa en espanol
      let textoRespuesta = null;
      try {
        const respuestaAnswer = await fetch(`${config.IA_SERVICE_URL}/assistant/answer`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pregunta: mensaje,
            consulta: plan.consulta,
            datos: datosAgregados,
          }),
          signal: controller.signal,
        });

        if (respuestaAnswer.ok) {
          const answerJson = await respuestaAnswer.json();
          textoRespuesta = answerJson.texto;
        }
      } catch (_err) {
        logger.warn('Fallo comunicacion con microservicio de IA para /assistant/answer');
      }

      if (!textoRespuesta) {
        textoRespuesta = this._generarRespuestaLocal(plan.consulta, datosAgregados);
      }

      return {
        texto: textoRespuesta,
        consulta_ejecutada: plan.consulta,
        periodo: plan.parametros?.periodo || 'actual',
        datos: datosAgregados,
      };
    } finally {
      clearTimeout(timeout);
    }
  }

  _clasificarConsultaLocal(mensaje) {
    const texto = mensaje.toLowerCase();
    if (texto.includes('ganancia') || texto.includes('beneficio') || texto.includes('utilidad')) {
      return { consulta: 'ganancia_periodo', parametros: {} };
    }
    if (texto.includes('inventario') || texto.includes('stock') || texto.includes('disponible')) {
      return { consulta: 'inventario_estado', parametros: {} };
    }
    if (texto.includes('antiguedad') || texto.includes('viejo') || texto.includes('dias') && texto.includes('publicada')) {
      return { consulta: 'inventario_antiguedad', parametros: {} };
    }
    if (texto.includes('mas vendido') || texto.includes('top') || texto.includes('popular')) {
      return { consulta: 'mas_vendidos', parametros: {} };
    }
    if (texto.includes('sell through') || texto.includes('tasa de venta')) {
      return { consulta: 'sell_through', parametros: {} };
    }
    if (texto.includes('dias hasta la venta') || texto.includes('tiempo en vender')) {
      return { consulta: 'dias_hasta_venta', parametros: {} };
    }
    if (texto.includes('cliente') || texto.includes('segmento')) {
      return { consulta: 'clientes_segmento', parametros: {} };
    }
    if (texto.includes('pedido') || texto.includes('pendiente')) {
      return { consulta: 'pedidos_estado', parametros: {} };
    }
    if (texto.includes('prediccion') || texto.includes('demanda') || texto.includes('futuro')) {
      return { consulta: 'prediccion_demanda', parametros: {} };
    }
    if (texto.includes('kpi') || texto.includes('resumen') || texto.includes('dashboard')) {
      return { consulta: 'kpi_resumen', parametros: {} };
    }
    return { consulta: 'ventas_periodo', parametros: {} };
  }

  async _ejecutarConsulta(consulta, params) {
    switch (consulta) {
      case 'ventas_periodo':
        return ReporteService.generar('ventas', params);
      case 'ganancia_periodo':
        return ReporteService.generar('ganancia', params);
      case 'inventario_estado':
        return ReporteService.generar('inventario', params);
      case 'inventario_antiguedad':
        return ReporteService.generar('antiguedad', params);
      case 'sell_through':
        return ReporteService.generar('sell_through', params);
      case 'dias_hasta_venta':
        return ReporteService.generar('dias_hasta_venta', params);
      case 'clientes_segmento':
        return ReporteService.generar('segmentos', params);
      case 'kpi_resumen':
        return ReporteService.resumenKpi(params.periodo);
      case 'prediccion_demanda':
        return PrediccionService.consultar();
      case 'pedidos_estado':
        return Order.aggregate([
          { $group: { _id: '$estado_flujo', total: { $sum: 1 }, monto: { $sum: '$total' } } },
        ]);
      case 'mas_vendidos':
        return Order.aggregate([
          { $match: { estado_flujo: { $in: ['pagado', 'entregado'] } } },
          { $unwind: '$items' },
          { $group: { _id: '$items.sku', titulo: { $first: '$items.titulo' }, cantidad: { $sum: 1 } } },
          { $sort: { cantidad: -1 } },
          { $limit: 10 },
        ]);
      default:
        return ReporteService.resumenKpi('actual');
    }
  }

  _generarRespuestaLocal(consulta, datos) {
    switch (consulta) {
      case 'ganancia_periodo':
        return `Segun las cifras registradas, los ingresos totales son de ${datos.total_ingresos || 0} con un costo asociado de ${datos.total_costo || 0}, dejando una ganancia neta estimada de ${datos.ganancia_neta || 0}.`;
      case 'kpi_resumen':
        return `Resumen actual: ventas de ${datos.ventas_periodo || 0} (${datos.variacion_ventas_porcentaje}% respecto al periodo anterior), con ${datos.pedidos_pendientes || 0} pedidos pendientes y ${datos.prendas_disponibles || 0} prendas en inventario.`;
      case 'ventas_periodo':
        return `Se han consultado las ventas correspondientes al periodo solicitado. Puede verificar los totales agrupados en la tabla anexa.`;
      default:
        return `Aqui tienes la informacion consolidada segun los registros de la tienda. Puedes revisar el desglose en la tabla inferior.`;
    }
  }
}

export default new AsistenteService();
