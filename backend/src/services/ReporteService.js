import mongoose from 'mongoose';
import { Order, Product, Customer, BusinessDocument } from '@vintagitozzz/database';
import { AppError } from '../utils/AppError.js';
import { DAY_MS } from '../utils/time.js';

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
    return resultado[0] || {
      total_ingresos: 0,
      total_costo: 0,
      ganancia_neta: 0,
      prendas_con_costo: 0,
      prendas_sin_costo: 0,
    };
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

  async _reporteSellThrough(filtros = {}) {
    const match = {
      estado_publicacion: 'publicada',
      fecha_publicacion: { $ne: null },
    };

    if (filtros.desde || filtros.hasta) {
      match.fecha_publicacion = { $ne: null };
      if (filtros.desde) match.fecha_publicacion.$gte = new Date(filtros.desde);
      if (filtros.hasta) match.fecha_publicacion.$lte = new Date(filtros.hasta);
    }
    if (filtros.estilo && mongoose.isValidObjectId(filtros.estilo)) {
      match.estilo_id = new mongoose.Types.ObjectId(filtros.estilo);
    }
    if (filtros.coleccion && mongoose.isValidObjectId(filtros.coleccion)) {
      match.coleccion_id = new mongoose.Types.ObjectId(filtros.coleccion);
    }
    if (filtros.tipo && mongoose.isValidObjectId(filtros.tipo)) {
      match.tipo_id = new mongoose.Types.ObjectId(filtros.tipo);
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
      { $unwind: { path: '$coleccion', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          coleccion_id: '$_id',
          coleccion_nombre: { $ifNull: ['$coleccion.nombre', 'Sin colección'] },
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
    if (filtros.estilo && mongoose.isValidObjectId(filtros.estilo)) {
      match.estilo_id = new mongoose.Types.ObjectId(filtros.estilo);
    }
    if (filtros.coleccion && mongoose.isValidObjectId(filtros.coleccion)) {
      match.coleccion_id = new mongoose.Types.ObjectId(filtros.coleccion);
    }
    if (filtros.tipo && mongoose.isValidObjectId(filtros.tipo)) {
      match.tipo_id = new mongoose.Types.ObjectId(filtros.tipo);
    }

    const pipeline = [
      { $match: match },
      {
        $project: {
          estilo_id: 1,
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
          _id: '$estilo_id',
          dias: { $push: '$dias_hasta_venta' },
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
      { $unwind: { path: '$estilo', preserveNullAndEmptyArrays: true } },
    ];

    const grupos = await Product.aggregate(pipeline);

    return grupos.map((g) => {
      const diasValidos = (g.dias || [])
        .map((d) => (typeof d === 'number' && !Number.isNaN(d) ? d : 0))
        .sort((a, b) => a - b);

      let mediana = 0;
      if (diasValidos.length > 0) {
        const mid = Math.floor(diasValidos.length / 2);
        mediana = diasValidos.length % 2 !== 0
          ? diasValidos[mid]
          : (diasValidos[mid - 1] + diasValidos[mid]) / 2;
      }

      const promedio = diasValidos.length > 0
        ? diasValidos.reduce((acc, v) => acc + v, 0) / diasValidos.length
        : 0;

      return {
        estilo_nombre: g.estilo?.nombre || 'General',
        mediana_dias: Math.round(mediana * 10) / 10,
        promedio_dias: Math.round(promedio * 10) / 10,
        total_prendas: diasValidos.length,
      };
    });
  }

  async _reporteAntiguedad(_filtros) {
    const ahora = new Date();
    const d30 = new Date(ahora.getTime() - 30 * DAY_MS);
    const d60 = new Date(ahora.getTime() - 60 * DAY_MS);
    const d90 = new Date(ahora.getTime() - 90 * DAY_MS);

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
        estado_flujo: { $in: ['pagado', 'entregado'] },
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

    const WEEK_DAYS = 7;
    function weeklySeries(range) {
      const days = Math.round((range.to - range.from) / DAY_MS);
      const weekCount = Math.max(1, Math.floor(days / WEEK_DAYS));
      return Array.from({ length: weekCount }, (_, index) => {
        const week = {
          from: new Date(range.from.getTime() + index * WEEK_DAYS * DAY_MS),
          to: index === weekCount - 1
            ? range.to
            : new Date(range.from.getTime() + (index + 1) * WEEK_DAYS * DAY_MS - 1),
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
      resumen: [
        summary('ingresos', 'Ingresos', current.ingresos, 'moneda'),
        summary('gastos', 'Gastos', current.gastos, 'moneda'),
        summary('ganancia_neta', 'Ganancia neta', current.ganancia_neta, 'moneda'),
        summary('pedidos', 'Pedidos', current.pedidos),
      ],
    };
  }

  async resumenDashboard(query = {}) {
    const from = Date.parse(query.desde);
    const to = Date.parse(query.hasta);
    if (Number.isNaN(from) || Number.isNaN(to) || from >= to) {
      throw AppError.unprocessable('El periodo no es válido', { campos: ['desde', 'hasta'] });
    }

    const range = { from, to };
    const previous = { from: range.from - (range.to - range.from), to: range.from };

    const [orders, products] = await Promise.all([
      Order.find({}).lean(),
      Product.find({}).lean(),
    ]);

    const ordersMap = new Map(orders.map((o) => [String(o._id), o]));

    const time = (iso) => (iso ? new Date(iso).getTime() : null);
    const toIso = (instant) => new Date(instant).toISOString();

    const inRange = (iso, r) => {
      const instant = time(iso);
      return instant !== null && instant >= r.from && instant < r.to;
    };

    const soldStates = new Set(['pagado', 'entregado']);
    const soldItems = (r) =>
      orders
        .filter((order) => soldStates.has(order.estado_flujo) && inRange(order.fecha_pago, r))
        .flatMap((order) => order.items || []);

    const sumBy = (items, amount) => items.reduce((total, item) => total + amount(item), 0);
    const salesAmount = (r) => sumBy(soldItems(r), (item) => item.precio_unitario || 0);

    const profit = (r) => {
      const items = soldItems(r);
      const withCost = items.filter((item) => item.costo_unitario !== null && item.costo_unitario !== undefined);
      return {
        valor: sumBy(withCost, (item) => (item.precio_unitario || 0) - (item.costo_unitario || 0)),
        sinCosto: items.length - withCost.length,
      };
    };

    const reservedSince = (product) => {
      if (product.estado_stock !== 'reservada') return null;
      return time(ordersMap.get(String(product.reservado_orden))?.createdAt) ?? 0;
    };

    const isAvailableAt = (product, instant) => {
      const publishedAt = time(product.fecha_publicacion);
      const soldAt = time(product.fecha_venta);
      const reservedAt = reservedSince(product);
      return (
        product.estado_publicacion === 'publicada'
        && publishedAt !== null
        && publishedAt <= instant
        && (soldAt === null || soldAt > instant)
        && (reservedAt === null || reservedAt > instant)
      );
    };

    const availableAt = (instant) => products.filter((product) => isAvailableAt(product, instant));
    const agedAt = (instant) =>
      availableAt(instant).filter((product) => instant - time(product.fecha_publicacion) > 60 * DAY_MS).length;

    const pendingOrdersAt = (instant) =>
      orders.filter((order) => order.estado_flujo === 'pendiente' && time(order.createdAt) <= instant).length;

    const sellThrough = (r) => {
      const soldCount = soldItems(r).length;
      const stocked = products.filter(
        (product) =>
          time(product.fecha_publicacion) < r.to
          && (time(product.fecha_venta) === null || time(product.fecha_venta) >= r.from),
      ).length;
      return stocked ? Math.round((soldCount / stocked) * 1000) / 10 : 0;
    };

    const weeklySales = (r) => {
      const weeks = [];
      const WEEK_MS = 7 * DAY_MS;
      for (let f = r.from; f < r.to; f += WEEK_MS) {
        const week = { from: f, to: Math.min(f + WEEK_MS, r.to) };
        weeks.push({ desde: toIso(week.from), hasta: toIso(week.to), monto: salesAmount(week) });
      }
      return weeks;
    };

    const inventoryDistribution = () => {
      const counts = { disponibles: 0, reservadas: 0, vendidas: 0 };
      const keyByStock = { disponible: 'disponibles', reservada: 'reservadas', vendida: 'vendidas' };
      products.forEach((product) => {
        const stock = product.estado_stock || 'disponible';
        if (counts[keyByStock[stock]] !== undefined) {
          counts[keyByStock[stock]] += 1;
        }
      });
      return { ...counts, total: products.length };
    };

    const currentProfit = profit(range);
    const prevProfit = profit(previous);

    return {
      periodo: { desde: toIso(range.from), hasta: toIso(range.to) },
      periodo_anterior: { desde: toIso(previous.from), hasta: toIso(previous.to) },
      kpis: {
        ventas: { valor: salesAmount(range), anterior: salesAmount(previous) },
        ganancia: { valor: currentProfit.valor, anterior: prevProfit.valor, prendas_sin_costo: currentProfit.sinCosto },
        pedidos_pendientes: { valor: pendingOrdersAt(range.to), anterior: pendingOrdersAt(previous.to) },
        prendas_disponibles: { valor: availableAt(range.to).length, anterior: availableAt(previous.to).length },
        sell_through: { valor: sellThrough(range), anterior: sellThrough(previous) },
        prendas_antiguas: { valor: agedAt(range.to), anterior: agedAt(previous.to), umbral_dias: 60 },
      },
      ventas_semanales: weeklySales(range),
      inventario: inventoryDistribution(),
    };
  }

  async resumenKpi(_periodo) {
    const ahora = new Date();
    const inicioMesActual = new Date(ahora.getFullYear(), ahora.getMonth(), 1);
    const inicioMesAnterior = new Date(ahora.getFullYear(), ahora.getMonth() - 1, 1);

    const [ventasActual, ventasAnterior, pedidosPendientes, prendasDisponibles, prendas60Dias]
      = await Promise.all([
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
          fecha_publicacion: { $lt: new Date(ahora.getTime() - 60 * DAY_MS) },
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

    if (datos.columnas && Array.isArray(datos.filas)) {
      const headerLine = datos.columnas.map((col) => escapeCell(col.etiqueta)).join(DELIMITER);
      const rowLines = datos.filas.map((row) =>
        datos.columnas.map((col) => escapeCell(row[col.clave])).join(DELIMITER),
      );
      return BOM + [headerLine, ...rowLines].join('\r\n');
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
