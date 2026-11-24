import mongoose from 'mongoose';
import { Order, Product, Customer } from '../models/index.js';
import { AppError } from '../utils/AppError.js';

class ReporteService {
  /**
   * Ejecuta consultas agregadas segun el tipo de reporte solicitado.
   */
  async generar(tipo, filtros = {}) {
    switch (tipo) {
      case 'ventas':
        return this._reporteVentas(filtros);
      case 'ganancia':
        return this._reporteGanancia(filtros);
      case 'inventario':
        return this._reporteInventario(filtros);
      case 'sell_through':
        return this._reporteSellThrough(filtros);
      case 'dias_hasta_venta':
        return this._reporteDiasHastaVenta(filtros);
      case 'antiguedad':
        return this._reporteAntiguedad(filtros);
      case 'segmentos':
        return this._reporteSegmentos();
      default:
        throw AppError.badRequest(`Tipo de reporte desconocido: ${tipo}`);
    }
  }

  async _reporteVentas(filtros) {
    const match = { estado_flujo: { $in: ['pagado', 'entregado'] } };
    if (filtros.desde || filtros.hasta) {
      match.fecha_pago = {};
      if (filtros.desde) match.fecha_pago.$gte = new Date(filtros.desde);
      if (filtros.hasta) match.fecha_pago.$lte = new Date(filtros.hasta);
    }

    const agrupar = filtros.agrupar || 'mes';
    let formatoFecha = '%Y-%m';
    if (agrupar === 'dia') formatoFecha = '%Y-%m-%d';
    if (agrupar === 'semana') formatoFecha = '%Y-W%V';

    const pipeline = [
      { $match: match },
      { $unwind: '$items' },
      {
        $group: {
          _id: { $dateToString: { format: formatoFecha, date: '$fecha_pago' } },
          monto_total: { $sum: '$items.precio_unitario' },
          prendas_vendidas: { $sum: 1 },
          pedidos_totales: { $addToSet: '$_id' },
        },
      },
      {
        $project: {
          periodo: '$_id',
          monto_total: 1,
          prendas_vendidas: 1,
          pedidos_totales: { $size: '$pedidos_totales' },
          _id: 0,
        },
      },
      { $sort: { periodo: 1 } },
    ];

    return Order.aggregate(pipeline);
  }

  async _reporteGanancia(filtros) {
    const match = { estado_flujo: { $in: ['pagado', 'entregado'] } };
    if (filtros.desde || filtros.hasta) {
      match.fecha_pago = {};
      if (filtros.desde) match.fecha_pago.$gte = new Date(filtros.desde);
      if (filtros.hasta) match.fecha_pago.$lte = new Date(filtros.hasta);
    }

    const pipeline = [
      { $match: match },
      { $unwind: '$items' },
      {
        $group: {
          _id: null,
          total_ingresos: { $sum: '$items.precio_unitario' },
          total_costo: { $sum: '$items.costo_unitario' },
          prendas_con_costo: {
            $sum: { $cond: [{ $gt: ['$items.costo_unitario', 0] }, 1, 0] },
          },
          prendas_sin_costo: {
            $sum: { $cond: [{ $eq: ['$items.costo_unitario', 0] }, 1, 0] },
          },
        },
      },
      {
        $project: {
          _id: 0,
          total_ingresos: 1,
          total_costo: 1,
          ganancia_neta: { $subtract: ['$total_ingresos', '$total_costo'] },
          prendas_con_costo: 1,
          prendas_sin_costo: 1,
        },
      },
    ];

    const resultado = await Order.aggregate(pipeline);
    return resultado[0] || { total_ingresos: 0, total_costo: 0, ganancia_neta: 0, prendas_con_costo: 0, prendas_sin_costo: 0 };
  }

  async _reporteInventario(filtros) {
    const match = {};
    if (filtros.estilo) match.estilo_id = new mongoose.Types.ObjectId(filtros.estilo);
    if (filtros.coleccion) match.coleccion_id = new mongoose.Types.ObjectId(filtros.coleccion);

    const pipeline = [
      { $match: match },
      {
        $group: {
          _id: '$estado_stock',
          total: { $sum: 1 },
          valor_estimado: { $sum: '$precio' },
        },
      },
      {
        $project: {
          estado: '$_id',
          total: 1,
          valor_estimado: 1,
          _id: 0,
        },
      },
    ];

    return Product.aggregate(pipeline);
  }

  async _reporteSellThrough(filtros) {
    const match = {};
    if (filtros.desde || filtros.hasta) {
      match.createdAt = {};
      if (filtros.desde) match.createdAt.$gte = new Date(filtros.desde);
      if (filtros.hasta) match.createdAt.$lte = new Date(filtros.hasta);
    }

    const pipeline = [
      { $match: match },
      {
        $group: {
          _id: '$coleccion_id',
          publicadas: { $sum: 1 },
          vendidas: {
            $sum: { $cond: [{ $eq: ['$estado_stock', 'vendida'] }, 1, 0] },
          },
        },
      },
      {
        $lookup: {
          from: 'collections',
          localField: '_id',
          foreignField: '_id',
          as: 'coleccion',
        },
      },
      { $unwind: '$coleccion' },
      {
        $project: {
          _id: 0,
          coleccion_id: '$_id',
          coleccion_nombre: '$coleccion.nombre',
          publicadas: 1,
          vendidas: 1,
          sell_through_porcentaje: {
            $multiply: [{ $divide: ['$vendidas', '$publicadas'] }, 100],
          },
        },
      },
    ];

    return Product.aggregate(pipeline);
  }

  async _reporteDiasHastaVenta(filtros) {
    const match = {
      estado_stock: 'vendida',
      fecha_publicacion: { $ne: null },
      fecha_venta: { $ne: null },
    };

    const pipeline = [
      { $match: match },
      {
        $project: {
          estilo_id: 1,
          dias_hasta_venta: {
            $divide: [
              { $subtract: ['$fecha_venta', '$fecha_publicacion'] },
              1000 * 60 * 60 * 24,
            ],
          },
        },
      },
      {
        $group: {
          _id: '$estilo_id',
          dias: { $push: '$dias_hasta_venta' },
          promedio_dias: { $avg: '$dias_hasta_venta' },
        },
      },
      {
        $lookup: {
          from: 'styles',
          localField: '_id',
          foreignField: '_id',
          as: 'estilo',
        },
      },
      { $unwind: '$estilo' },
      {
        $project: {
          _id: 0,
          estilo_nombre: '$estilo.nombre',
          promedio_dias: { $round: ['$promedio_dias', 1] },
        },
      },
    ];

    return Product.aggregate(pipeline);
  }

  async _reporteAntiguedad(_filtros) {
    const ahora = new Date();
    const d30 = new Date(ahora.getTime() - 30 * 24 * 60 * 60 * 1000);
    const d60 = new Date(ahora.getTime() - 60 * 24 * 60 * 60 * 1000);
    const d90 = new Date(ahora.getTime() - 90 * 24 * 60 * 60 * 1000);

    const pipeline = [
      {
        $match: {
          estado_stock: 'disponible',
          estado_publicacion: 'publicada',
          fecha_publicacion: { $ne: null },
        },
      },
      {
        $facet: {
          tramos: [
            {
              $bucket: {
                groupBy: '$fecha_publicacion',
                boundaries: [new Date(0), d90, d60, d30, ahora],
                default: 'mas_antiguas',
                output: { count: { $sum: 1 } },
              },
            },
          ],
          revision_mayor_60: [
            { $match: { fecha_publicacion: { $lt: d60 } } },
            { $project: { sku: 1, titulo: 1, precio: 1, fecha_publicacion: 1 } },
          ],
        },
      },
    ];

    const resultado = await Product.aggregate(pipeline);
    return resultado[0];
  }

  async _reporteSegmentos() {
    return Customer.aggregate([
      {
        $group: {
          _id: '$segmento',
          cantidad: { $sum: 1 },
        },
      },
      {
        $project: {
          segmento: '$_id',
          cantidad: 1,
          _id: 0,
        },
      },
    ]);
  }

  /**
   * Resumen de KPI para la pantalla Dashboard.
   */
  async resumenKpi(_periodo) {
    const ahora = new Date();
    const inicioMesActual = new Date(ahora.getFullYear(), ahora.getMonth(), 1);
    const inicioMesAnterior = new Date(ahora.getFullYear(), ahora.getMonth() - 1, 1);

    const [ventasActual, ventasAnterior, pedidosPendientes, prendasDisponibles, prendas60Dias] =
      await Promise.all([
        Order.aggregate([
          { $match: { estado_flujo: { $in: ['pagado', 'entregado'] }, fecha_pago: { $gte: inicioMesActual } } },
          { $group: { _id: null, total: { $sum: '$total' }, count: { $sum: 1 } } },
        ]),
        Order.aggregate([
          {
            $match: {
              estado_flujo: { $in: ['pagado', 'entregado'] },
              fecha_pago: { $gte: inicioMesAnterior, $lt: inicioMesActual },
            },
          },
          { $group: { _id: null, total: { $sum: '$total' }, count: { $sum: 1 } } },
        ]),
        Order.countDocuments({ estado_flujo: 'pendiente' }),
        Product.countDocuments({ estado_stock: 'disponible', estado_publicacion: 'publicada' }),
        Product.countDocuments({
          estado_stock: 'disponible',
          estado_publicacion: 'publicada',
          fecha_publicacion: { $lt: new Date(ahora.getTime() - 60 * 24 * 60 * 60 * 1000) },
        }),
      ]);

    const montoActual = ventasActual[0]?.total || 0;
    const montoAnterior = ventasAnterior[0]?.total || 0;
    const variacionVentas = montoAnterior === 0 ? 100 : ((montoActual - montoAnterior) / montoAnterior) * 100;

    return {
      ventas_periodo: montoActual,
      variacion_ventas_porcentaje: Math.round(variacionVentas * 10) / 10,
      pedidos_pendientes: pedidosPendientes,
      prendas_disponibles: prendasDisponibles,
      prendas_mas_60_dias: prendas60Dias,
    };
  }

  /**
   * Exporta a CSV los datos de reporte solicitados.
   */
  async exportarCsv(tipo, filtros = {}) {
    const datos = await this.generar(tipo, filtros);
    if (!datos || datos.length === 0) {
      return 'Sin datos para exportar';
    }

    const registros = Array.isArray(datos) ? datos : [datos];
    const cabeceras = Object.keys(registros[0]);

    const lineas = [cabeceras.join(';')];
    for (const fila of registros) {
      const valores = cabeceras.map((campo) => {
        const val = fila[campo];
        return typeof val === 'object' ? JSON.stringify(val) : String(val);
      });
      lineas.push(valores.join(';'));
    }

    return '\uFEFF' + lineas.join('\r\n'); // BOM para apertura limpia en Excel
  }

  /**
   * Importacion masiva de ventas historicas desde CSV.
   */
  async importarVentas(lineasCsv = '') {
    const lineas = lineasCsv.split('\n').filter((l) => l.trim().length > 0);
    if (lineas.length <= 1) {
      throw AppError.badRequest('Archivo CSV vacio o sin filas');
    }

    const cabecera = lineas[0].split(';').map((c) => c.trim().toLowerCase());
    const fallidas = [];
    let importadas = 0;

    for (let i = 1; i < lineas.length; i++) {
      const fila = lineas[i].split(';').map((v) => v.trim());
      try {
        const registro = {};
        cabecera.forEach((campo, idx) => {
          registro[campo] = fila[idx];
        });

        const nuevaOrden = new Order({
          codigo_orden: `IMP-${Date.now()}-${i}`,
          items: [
            {
              titulo: registro.prenda || 'Prenda historica importada',
              precio_unitario: Number(registro.precio) || 0,
              costo_unitario: Number(registro.costo) || 0,
            },
          ],
          total: Number(registro.precio) || 0,
          estado_flujo: 'pagado',
          fecha_pago: registro.fecha ? new Date(registro.fecha) : new Date(),
          origen: 'importado',
          idempotency_key: `import-${Date.now()}-${i}`,
        });

        await nuevaOrden.save();
        importadas++;
      } catch (error) {
        fallidas.push({ fila: i, error: error.message });
      }
    }

    return { importadas, fallidas };
  }
}

export default new ReporteService();
