import {
  BusinessDocument,
  Customer,
  DASHBOARD_PERIOD_MESSAGE,
  INVENTORY_AGE_BUCKETS_DAYS,
  INVENTORY_REVIEW_AFTER_DAYS,
  grossProfit,
  Order,
  Product,
  salesKpis,
  SOLD_ORDER_STATES,
} from '@vintagitozzz/database';
import { AppError } from '../utils/AppError.js';
import { median } from '../utils/median.js';
import { DAY_MS, WEEK_MS } from '../utils/time.js';
import { PRODUCT_DIMENSIONS, itemTaxonomyStages, taxonomyMatch } from './productTaxonomy.js';

function groupingDimension(requested, fallback) {
  const name = Object.hasOwn(PRODUCT_DIMENSIONS, requested) ? requested : fallback;
  return { name, ...PRODUCT_DIMENSIONS[name] };
}

const WEEK_DAYS = WEEK_MS / DAY_MS;

// Una prenda sin precio de compra no tiene ganancia conocida: contarla como costo 0 inflaría la ganancia.
const ITEM_HAS_COST = { $ne: [{ $ifNull: ['$items.costo_unitario', null] }, null] };

function dashboardRange(filtros) {
  const from = new Date(filtros.desde);
  const to = new Date(filtros.hasta);
  if (
    typeof filtros.desde !== 'string'
    || typeof filtros.hasta !== 'string'
    || !Number.isFinite(from.getTime())
    || !Number.isFinite(to.getTime())
    || from >= to
  ) {
    throw AppError.unprocessable(DASHBOARD_PERIOD_MESSAGE, { campos: ['desde', 'hasta'] });
  }
  return { from, to };
}

class ReporteService {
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
      case 'finanzas':
        return this._reporteFinanzas(filtros);
      default:
        throw AppError.notFound(`Tipo de reporte desconocido: ${tipo}`);
    }
  }

  async _reporteVentas(filtros) {
    const match = { estado_flujo: { $in: SOLD_ORDER_STATES } };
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
      ...itemTaxonomyStages(filtros),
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
    const match = { estado_flujo: { $in: SOLD_ORDER_STATES } };
    if (filtros.desde || filtros.hasta) {
      match.fecha_pago = {};
      if (filtros.desde) match.fecha_pago.$gte = new Date(filtros.desde);
      if (filtros.hasta) match.fecha_pago.$lte = new Date(filtros.hasta);
    }

    const pipeline = [
      { $match: match },
      { $unwind: '$items' },
      ...itemTaxonomyStages(filtros),
      {
        $group: {
          _id: null,
          total_ingresos: { $sum: '$items.precio_unitario' },
          total_costo: { $sum: { $cond: [ITEM_HAS_COST, '$items.costo_unitario', 0] } },
          ingresos_con_costo: { $sum: { $cond: [ITEM_HAS_COST, '$items.precio_unitario', 0] } },
          prendas_con_costo: { $sum: { $cond: [ITEM_HAS_COST, 1, 0] } },
          prendas_sin_costo: { $sum: { $cond: [ITEM_HAS_COST, 0, 1] } },
        },
      },
      {
        $project: {
          _id: 0,
          total_ingresos: 1,
          total_costo: 1,
          ganancia_neta: { $subtract: ['$ingresos_con_costo', '$total_costo'] },
          prendas_con_costo: 1,
          prendas_sin_costo: 1,
        },
      },
    ];

    const resultado = await Order.aggregate(pipeline);
    return resultado[0] || {
      total_ingresos: 0,
      total_costo: 0,
      ganancia_neta: 0,
      prendas_con_costo: 0,
      prendas_sin_costo: 0,
    };
  }

  async _reporteInventario(filtros) {
    const pipeline = [
      { $match: taxonomyMatch(filtros) },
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

  async _reporteSellThrough(filtros = {}) {
    const dimension = groupingDimension(filtros.dimension, 'coleccion');
    const match = {
      estado_publicacion: 'publicada',
      fecha_publicacion: { $ne: null },
    };

    if (filtros.desde || filtros.hasta) {
      match.fecha_publicacion = { $ne: null };
      if (filtros.desde) match.fecha_publicacion.$gte = new Date(filtros.desde);
      if (filtros.hasta) match.fecha_publicacion.$lte = new Date(filtros.hasta);
    }
    Object.assign(match, taxonomyMatch(filtros));

    const pipeline = [
      { $match: match },
      {
        $group: {
          _id: `$${dimension.field}`,
          publicadas: { $sum: 1 },
          vendidas: {
            $sum: { $cond: [{ $eq: ['$estado_stock', 'vendida'] }, 1, 0] },
          },
        },
      },
      {
        $lookup: {
          from: dimension.model.collection.name,
          localField: '_id',
          foreignField: '_id',
          as: 'grupo',
        },
      },
      { $unwind: { path: '$grupo', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          [`${dimension.name}_id`]: '$_id',
          [`${dimension.name}_nombre`]: { $ifNull: ['$grupo.nombre', dimension.emptyLabel] },
          publicadas: 1,
          vendidas: 1,
          sell_through_porcentaje: {
            $cond: [
              { $gt: ['$publicadas', 0] },
              { $round: [{ $multiply: [{ $divide: ['$vendidas', '$publicadas'] }, 100] }, 1] },
              0,
            ],
          },
        },
      },
    ];

    return Product.aggregate(pipeline);
  }

  async _reporteDiasHastaVenta(filtros = {}) {
    const dimension = groupingDimension(filtros.dimension, 'estilo');
    const match = {
      estado_stock: 'vendida',
      fecha_publicacion: { $ne: null },
      fecha_venta: { $ne: null },
    };

    if (filtros.desde || filtros.hasta) {
      match.fecha_venta = { $ne: null };
      if (filtros.desde) match.fecha_venta.$gte = new Date(filtros.desde);
      if (filtros.hasta) match.fecha_venta.$lte = new Date(filtros.hasta);
    }
    Object.assign(match, taxonomyMatch(filtros));

    const pipeline = [
      { $match: match },
      {
        $project: {
          [dimension.field]: 1,
          dias_hasta_venta: {
            $divide: [
              { $subtract: ['$fecha_venta', '$fecha_publicacion'] },
              DAY_MS,
            ],
          },
        },
      },
      {
        $group: {
          _id: `$${dimension.field}`,
          dias: { $push: '$dias_hasta_venta' },
        },
      },
      {
        $lookup: {
          from: dimension.model.collection.name,
          localField: '_id',
          foreignField: '_id',
          as: 'grupo',
        },
      },
      { $unwind: { path: '$grupo', preserveNullAndEmptyArrays: true } },
    ];

    const grupos = await Product.aggregate(pipeline);

    return grupos.map((g) => {
      const diasValidos = (g.dias || [])
        .map((d) => (typeof d === 'number' && !Number.isNaN(d) ? d : 0));
      const mediana = median(diasValidos);

      const promedio = diasValidos.length > 0
        ? diasValidos.reduce((acc, v) => acc + v, 0) / diasValidos.length
        : 0;

      return {
        [`${dimension.name}_nombre`]: g.grupo?.nombre || dimension.emptyLabel,
        mediana_dias: Math.round(mediana * 10) / 10,
        promedio_dias: Math.round(promedio * 10) / 10,
        total_prendas: diasValidos.length,
      };
    });
  }

  async _reporteAntiguedad(filtros = {}) {
    const ahora = new Date();
    const daysAgo = (days) => new Date(ahora.getTime() - days * DAY_MS);
    const oldestFirst = [...INVENTORY_AGE_BUCKETS_DAYS].reverse().map(daysAgo);

    const pipeline = [
      {
        $match: {
          estado_stock: 'disponible',
          estado_publicacion: 'publicada',
          fecha_publicacion: { $ne: null },
          ...taxonomyMatch(filtros),
        },
      },
      {
        $facet: {
          tramos: [
            {
              $bucket: {
                groupBy: '$fecha_publicacion',
                boundaries: [new Date(0), ...oldestFirst, ahora],
                default: 'mas_antiguas',
                output: { count: { $sum: 1 } },
              },
            },
          ],
          revision_mayor_60: [
            { $match: { fecha_publicacion: { $lt: daysAgo(INVENTORY_REVIEW_AFTER_DAYS) } } },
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

  async _reporteFinanzas(filtros) {
    if (!filtros.desde || !filtros.hasta) {
      throw AppError.unprocessable('Indica desde y hasta');
    }
    const from = filtros.desde ? new Date(`${filtros.desde}T00:00:00.000Z`) : null;
    const to = filtros.hasta ? new Date(`${filtros.hasta}T23:59:59.999Z`) : null;
    if (!from || !to || Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) {
      throw AppError.unprocessable('Indica desde y hasta');
    }

    const length = to - from + 1;
    const previous = { from: new Date(from.getTime() - length), to: new Date(from.getTime() - 1) };

    const [orders, documents] = await Promise.all([
      Order.find({
        estado_flujo: { $in: SOLD_ORDER_STATES },
        fecha_pago: { $gte: previous.from, $lte: to },
      }).lean(),
      BusinessDocument.find({
        monto: { $gt: 0 },
        fecha_documento: { $gte: previous.from, $lte: to },
      }).lean(),
    ]);

    const isWithin = (value, range) => Boolean(value) && new Date(value) >= range.from && new Date(value) <= range.to;
    const soldOrders = (range) => orders.filter((order) => isWithin(order.fecha_pago, range));
    const expenses = (range) => documents.filter((doc) => doc.monto > 0 && isWithin(doc.fecha_documento, range));

    const sum = (values) => values.reduce((total, value) => total + value, 0);
    const toDay = (date) => new Date(date).toISOString().slice(0, 10);
    const column = (clave, etiqueta, formato = 'texto') => ({ clave, etiqueta, formato });
    const summary = (clave, etiqueta, valor, formato = 'numero') => ({ clave, etiqueta, valor, formato });

    function totals(range) {
      const sold = soldOrders(range);
      const income = sum(sold.map((order) => order.total));
      const spent = sum(expenses(range).map((doc) => doc.monto));
      return { ingresos: income, gastos: spent, ganancia_neta: income - spent, pedidos: sold.length };
    }

    function weeklySeries(range) {
      const days = Math.round((range.to - range.from) / DAY_MS);
      const weekCount = Math.max(1, Math.floor(days / WEEK_DAYS));
      return Array.from({ length: weekCount }, (_, index) => {
        const week = {
          from: new Date(range.from.getTime() + index * WEEK_MS),
          to: index === weekCount - 1
            ? range.to
            : new Date(range.from.getTime() + (index + 1) * WEEK_MS - 1),
        };
        const { ingresos, gastos } = totals(week);
        return { desde: toDay(week.from), hasta: toDay(week.to), ingresos, gastos };
      });
    }

    function expensesByCategory(range) {
      const amounts = new Map();
      expenses(range).forEach(({ categoria, monto }) => {
        const cat = categoria || 'Sin categoría';
        amounts.set(cat, (amounts.get(cat) ?? 0) + monto);
      });
      return [...amounts].map(([categoria, monto]) => ({ categoria, monto })).sort((a, b) => b.monto - a.monto);
    }

    function movements(range) {
      const income = soldOrders(range).map((order) => ({
        fecha: toDay(order.fecha_pago),
        tipo: 'Ingreso',
        concepto: `Pedido ${order.codigo_orden}`,
        categoria: order.origen,
        monto: order.total,
      }));
      const spending = expenses(range).map((document) => ({
        fecha: toDay(document.fecha_documento),
        tipo: 'Gasto',
        concepto: document.notas || document.nombre_original,
        categoria: document.categoria,
        monto: document.monto,
      }));
      return [...income, ...spending].sort((a, b) => a.fecha.localeCompare(b.fecha));
    }

    function soldItems(range) {
      return soldOrders(range)
        .flatMap((order) => (order.items ?? []).map((item) => ({
          fecha: toDay(order.fecha_pago),
          pedido: order.codigo_orden,
          prenda: item.titulo,
          sku: item.sku,
          precio_venta: item.precio_unitario,
          precio_compra: item.costo_unitario ?? null,
          ganancia_bruta: grossProfit(item.precio_unitario, item.costo_unitario),
        })))
        .sort((a, b) => a.fecha.localeCompare(b.fecha));
    }

    const currentRange = { from, to };
    const current = totals(currentRange);
    const prev = totals(previous);

    return {
      titulo: 'Finanzas',
      kpis: Object.fromEntries(Object.keys(current).map((key) => [key, { valor: current[key], anterior: prev[key] }])),
      serie: weeklySeries(currentRange),
      gastos_por_categoria: expensesByCategory(currentRange),
      columnas: [
        column('fecha', 'Fecha', 'fecha'),
        column('tipo', 'Tipo'),
        column('concepto', 'Concepto'),
        column('categoria', 'Categoría'),
        column('monto', 'Monto', 'moneda'),
      ],
      filas: movements(currentRange),
      detalle_prendas: {
        titulo: 'Prendas vendidas',
        columnas: [
          column('fecha', 'Fecha', 'fecha'),
          column('pedido', 'Pedido'),
          column('prenda', 'Prenda'),
          column('sku', 'SKU'),
          column('precio_venta', 'Precio de venta', 'moneda'),
          column('precio_compra', 'Precio de compra', 'moneda'),
          column('ganancia_bruta', 'Ganancia bruta', 'moneda'),
        ],
        filas: soldItems(currentRange),
      },
      resumen: [
        summary('ingresos', 'Ingresos', current.ingresos, 'moneda'),
        summary('gastos', 'Gastos', current.gastos, 'moneda'),
        summary('ganancia_neta', 'Ganancia neta', current.ganancia_neta, 'moneda'),
        summary('pedidos', 'Pedidos', current.pedidos),
      ],
    };
  }

  async resumenKpi(filtros = {}) {
    const range = dashboardRange(filtros);
    const [orders, inventoryRows] = await Promise.all([
      Order.find({
        estado_flujo: { $in: SOLD_ORDER_STATES },
        fecha_pago: { $gte: range.from, $lt: range.to },
      }).select('fecha_pago total').lean(),
      Product.aggregate([{ $group: { _id: '$estado_stock', cantidad: { $sum: 1 } } }]),
    ]);

    const ventasSemanales = [];
    for (let desde = range.from; desde < range.to; desde = new Date(desde.getTime() + WEEK_MS)) {
      const hasta = new Date(Math.min(desde.getTime() + WEEK_MS, range.to.getTime()));
      const ventas = orders
        .filter((order) => order.fecha_pago >= desde && order.fecha_pago < hasta)
        .reduce((total, order) => total + order.total, 0);
      ventasSemanales.push({ desde: desde.toISOString(), hasta: hasta.toISOString(), monto: ventas });
    }

    const inventory = Object.fromEntries(inventoryRows.map(({ _id, cantidad }) => [_id, cantidad]));
    const disponibles = inventory.disponible ?? 0;
    const reservadas = inventory.reservada ?? 0;
    const vendidas = inventory.vendida ?? 0;

    return {
      periodo: { desde: range.from.toISOString(), hasta: range.to.toISOString() },
      kpis: salesKpis(ventasSemanales),
      ventas_semanales: ventasSemanales,
      inventario: { disponibles, reservadas, vendidas, total: disponibles + reservadas + vendidas },
    };
  }

  async exportarCsv(tipo, filtros = {}) {
    const datos = await this.generar(tipo, filtros);
    if (!datos) {
      return '\uFEFFSin datos para exportar';
    }

    const DELIMITER = ';';
    const BOM = '\uFEFF';
    const FORMULA_PREFIX = /^[=+\-@\t\r]/;

    const escapeCell = (value) => {
      if (value === null || value === undefined) return '';
      if (typeof value === 'number') return String(value);
      const text = FORMULA_PREFIX.test(value) ? `'${value}` : String(value);
      return /[";\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
    };

    const tableLines = ({ columnas, filas }) => [
      columnas.map((col) => escapeCell(col.etiqueta)).join(DELIMITER),
      ...filas.map((row) => columnas.map((col) => escapeCell(row[col.clave])).join(DELIMITER)),
    ];

    if (datos.columnas && Array.isArray(datos.filas)) {
      // El PDF imprime el mismo detalle de prendas debajo de los movimientos: el CSV lo sigue tras una línea vacía.
      const detail = datos.detalle_prendas;
      const detailLines = detail ? ['', escapeCell(detail.titulo), ...tableLines(detail)] : [];
      return BOM + [...tableLines(datos), ...detailLines].join('\r\n');
    }

    const registros = Array.isArray(datos) ? datos : [datos];
    if (registros.length === 0) {
      return BOM + 'Sin datos para exportar';
    }
    const cabeceras = Object.keys(registros[0]);
    const lineas = [cabeceras.map(escapeCell).join(DELIMITER)];
    for (const fila of registros) {
      const valores = cabeceras.map((campo) => {
        const val = fila[campo];
        return escapeCell(typeof val === 'object' ? JSON.stringify(val) : val);
      });
      lineas.push(valores.join(DELIMITER));
    }

    return BOM + lineas.join('\r\n');
  }

  async importarVentas(lineasCsv = '') {
    const lineas = lineasCsv.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lineas.length <= 1) {
      throw AppError.badRequest('Archivo CSV vacio o sin filas');
    }

    const cabecera = lineas[0].split(/[;,]/).map((c) => c.trim().toLowerCase().replaceAll('"', ''));
    const fallidas = [];
    let importadas = 0;

    for (let i = 1; i < lineas.length; i++) {
      const fila = lineas[i].split(/[;,]/).map((v) => v.trim().replaceAll('"', ''));
      try {
        const registro = {};
        cabecera.forEach((campo, idx) => {
          registro[campo] = fila[idx];
        });

        const titulo = registro.prenda || registro.titulo || registro.producto || registro.descripcion || 'Prenda historica importada';
        const precio = Number(registro.precio || registro.monto || registro.total || registro.precio_unitario) || 0;
        const costo = (registro.costo !== undefined && registro.costo !== null && registro.costo !== '')
          ? Number(registro.costo)
          : null;
        const fecha = registro.fecha ? new Date(registro.fecha) : new Date();
        const sku = registro.sku || null;
        const talla = registro.talla || null;

        const nuevaOrden = new Order({
          codigo_orden: registro.codigo_orden || `IMP-${Date.now()}-${i}`,
          items: [
            {
              titulo,
              sku,
              talla,
              precio_unitario: precio,
              costo_unitario: costo,
            },
          ],
          total: precio,
          estado_flujo: 'pagado',
          fecha_pago: fecha,
          origen: 'importado',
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
