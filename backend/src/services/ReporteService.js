import mongoose from 'mongoose';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { Customer } from '../models/Customer.js';
import { Style } from '../models/Style.js';
import { Collection } from '../models/Collection.js';
import { GarmentType } from '../models/GarmentType.js';
import { ORDER_STATUS, STOCK_STATUS, PUB_STATUS } from '../constants/index.js';
import { generateCsv, parseCsv } from '../utils/csv.js';
import { ValidationError } from '../errors/index.js';
import { getNextOrderCode } from '../utils/counter.js';

export class ReporteService {
  /**
   * Genera el reporte solicitado según el tipo y los filtros del panel de Finanzas (RF-21)
   */
  static async generar(tipo, filtros = {}) {
    switch (tipo) {
      case 'ventas':
        return this.reporteVentas(filtros);
      case 'ganancia':
        return this.reporteGanancia(filtros);
      case 'inventario':
        return this.reporteInventario(filtros);
      case 'sell_through':
        return this.reporteSellThrough(filtros);
      case 'dias_hasta_venta':
        return this.reporteDiasHastaVenta(filtros);
      case 'antiguedad':
        return this.reporteAntiguedad(filtros);
      case 'segmentos':
        return this.reporteSegmentos(filtros);
      default:
        throw new ValidationError(`Tipo de reporte "${tipo}" no reconocido`);
    }
  }

  /**
   * Reporte de ventas: suma de precio de prendas en pedidos pagados/entregados (PRD 2.2)
   */
  static async reporteVentas(filtros = {}) {
    const { desde, hasta, agrupar = 'dia' } = filtros;
    const match = {
      estado_flujo: { $in: [ORDER_STATUS.PAGADO, ORDER_STATUS.ENTREGADO] },
      fecha_pago: { $exists: true, $ne: null }
    };

    if (desde || hasta) {
      match.fecha_pago = {};
      if (desde) match.fecha_pago.$gte = new Date(desde);
      if (hasta) match.fecha_pago.$lte = new Date(hasta);
    }

    let dateFormat = '%Y-%m-%d';
    if (agrupar === 'mes') dateFormat = '%Y-%m';
    else if (agrupar === 'semana') dateFormat = '%Y-W%V';

    const pipeline = [
      { $match: match },
      { $unwind: '$items' },
      {
        $group: {
          _id: { $dateToString: { format: dateFormat, date: '$fecha_pago' } },
          total_ventas: { $sum: '$items.precio_unitario' },
          prendas_vendidas: { $sum: 1 },
          pedidos_unicos: { $addToSet: '$_id' }
        }
      },
      {
        $project: {
          periodo: '$_id',
          _id: 0,
          total_ventas: 1,
          prendas_vendidas: 1,
          cantidad_pedidos: { $size: '$pedidos_unicos' }
        }
      },
      { $sort: { periodo: 1 } }
    ];

    const serie = await Order.aggregate(pipeline);
    const totalMonto = serie.reduce((acc, s) => acc + s.total_ventas, 0);
    const totalPrendas = serie.reduce((acc, s) => acc + s.prendas_vendidas, 0);

    return {
      tipo: 'ventas',
      total_monto: totalMonto,
      total_prendas: totalPrendas,
      serie
    };
  }

  /**
   * Reporte de ganancia: precio de venta menos costo de compra (PRD 2.2)
   */
  static async reporteGanancia(filtros = {}) {
    const { desde, hasta } = filtros;
    const match = {
      estado_flujo: { $in: [ORDER_STATUS.PAGADO, ORDER_STATUS.ENTREGADO] },
      fecha_pago: { $exists: true, $ne: null }
    };

    if (desde || hasta) {
      match.fecha_pago = {};
      if (desde) match.fecha_pago.$gte = new Date(desde);
      if (hasta) match.fecha_pago.$lte = new Date(hasta);
    }

    const pedidos = await Order.find(match).lean();

    let totalVentas = 0;
    let totalCosto = 0;
    let totalGanancia = 0;
    let prendasConCosto = 0;
    let prendasSinCosto = 0;

    for (const ped of pedidos) {
      for (const item of ped.items) {
        totalVentas += item.precio_unitario;
        if (item.costo_unitario && item.costo_unitario > 0) {
          totalCosto += item.costo_unitario;
          totalGanancia += (item.precio_unitario - item.costo_unitario);
          prendasConCosto++;
        } else {
          prendasSinCosto++;
        }
      }
    }

    const margen = totalVentas > 0 ? (totalGanancia / totalVentas) * 100 : 0;

    return {
      tipo: 'ganancia',
      total_ventas: totalVentas,
      total_costo: totalCosto,
      ganancia_neta: totalGanancia,
      margen_porcentaje: Math.round(margen * 100) / 100,
      prendas_analizadas: prendasConCosto,
      prendas_excluidas_sin_costo: prendasSinCosto
    };
  }

  /**
   * Reporte de inventario: prendas disponibles, reservadas y vendidas
   */
  static async reporteInventario(filtros = {}) {
    const pipeline = [
      {
        $group: {
          _id: {
            estado_stock: '$estado_stock',
            estado_publicacion: '$estado_publicacion'
          },
          conteo: { $sum: 1 },
          valor_precio: { $sum: '$precio' },
          valor_costo: { $sum: '$costo' }
        }
      }
    ];

    const grupos = await Product.aggregate(pipeline);

    let disponibles = 0;
    let reservadas = 0;
    let vendidas = 0;
    let borradores = 0;
    let programadas = 0;
    let publicadas = 0;
    let valorInventarioDisponible = 0;

    for (const g of grupos) {
      if (g._id.estado_stock === STOCK_STATUS.DISPONIBLE) {
        disponibles += g.conteo;
        valorInventarioDisponible += g.valor_precio;
      }
      if (g._id.estado_stock === STOCK_STATUS.RESERVADA) reservadas += g.conteo;
      if (g._id.estado_stock === STOCK_STATUS.VENDIDA) vendidas += g.conteo;

      if (g._id.estado_publicacion === PUB_STATUS.BORRADOR) borradores += g.conteo;
      if (g._id.estado_publicacion === PUB_STATUS.PROGRAMADA) programadas += g.conteo;
      if (g._id.estado_publicacion === PUB_STATUS.PUBLICADA) publicadas += g.conteo;
    }

    return {
      tipo: 'inventario',
      disponibles,
      reservadas,
      vendidas,
      publicadas,
      programadas,
      borradores,
      valor_inventario_disponible: valorInventarioDisponible
    };
  }

  /**
   * Sell-through: % de prendas vendidas sobre publicadas por colección y periodo (PRD 2.2)
   */
  static async reporteSellThrough(filtros = {}) {
    const colecciones = await Collection.find({ activa: true }).lean();
    const resultados = [];

    for (const col of colecciones) {
      const [totalPublicadas, totalVendidas] = await Promise.all([
        Product.countDocuments({
          coleccion_id: col._id,
          fecha_publicacion: { $ne: null }
        }),
        Product.countDocuments({
          coleccion_id: col._id,
          estado_stock: STOCK_STATUS.VENDIDA
        })
      ]);

      const porcentaje = totalPublicadas > 0
        ? Math.round((totalVendidas / totalPublicadas) * 10000) / 100
        : 0;

      resultados.push({
        coleccion_id: col._id,
        coleccion: col.nombre,
        slug: col.slug,
        total_publicadas: totalPublicadas,
        total_vendidas: totalVendidas,
        sell_through_porcentaje: porcentaje
      });
    }

    return {
      tipo: 'sell_through',
      colecciones: resultados
    };
  }

  /**
   * Mediana de días hasta la venta: fecha_venta - fecha_publicacion (PRD 2.2)
   */
  static async reporteDiasHastaVenta(filtros = {}) {
    const prendasVendidas = await Product.find({
      estado_stock: STOCK_STATUS.VENDIDA,
      fecha_venta: { $ne: null },
      fecha_publicacion: { $ne: null }
    }).select('estilo_id coleccion_id tipo_id fecha_publicacion fecha_venta').lean();

    if (prendasVendidas.length === 0) {
      return { tipo: 'dias_hasta_venta', mediana_general_dias: 0, muestras: 0 };
    }

    const diasArr = prendasVendidas.map(p => {
      const diffMs = p.fecha_venta - p.fecha_publicacion;
      return Math.max(0, Math.round(diffMs / (1000 * 60 * 60 * 24)));
    }).sort((a, b) => a - b);

    const mid = Math.floor(diasArr.length / 2);
    const mediana = diasArr.length % 2 !== 0 ? diasArr[mid] : Math.round((diasArr[mid - 1] + diasArr[mid]) / 2);

    return {
      tipo: 'dias_hasta_venta',
      mediana_general_dias: mediana,
      muestras: diasArr.length
    };
  }

  /**
   * Antigüedad del inventario: 0-30, 31-60, 61-90 y >90 días con lista de revisión (PRD 2.2)
   */
  static async reporteAntiguedad(filtros = {}) {
    const ahora = new Date();
    const prendas = await Product.find({
      estado_stock: STOCK_STATUS.DISPONIBLE,
      estado_publicacion: PUB_STATUS.PUBLICADA
    }).select('sku titulo precio fecha_publicacion createdAt imagenes').lean();

    const tramos = {
      '0_a_30': 0,
      '31_a_60': 0,
      '61_a_90': 0,
      'mas_de_90': 0
    };

    const listaRevision = []; // Prendas con más de 60 días para liquidar o destacar (PRD 2.2)

    for (const p of prendas) {
      const fechaBase = p.fecha_publicacion || p.createdAt;
      const dias = Math.floor((ahora - fechaBase) / (1000 * 60 * 60 * 24));

      if (dias <= 30) tramos['0_a_30']++;
      else if (dias <= 60) tramos['31_a_60']++;
      else if (dias <= 90) {
        tramos['61_a_90']++;
        listaRevision.push({ ...p, dias_en_stock: dias });
      } else {
        tramos['mas_de_90']++;
        listaRevision.push({ ...p, dias_en_stock: dias });
      }
    }

    return {
      tipo: 'antiguedad',
      total_disponibles: prendas.length,
      tramos,
      total_mas_60_dias: listaRevision.length,
      lista_revision: listaRevision
    };
  }

  /**
   * Reporte de clientes por segmentos RFM
   */
  static async reporteSegmentos() {
    const pipeline = [
      {
        $group: {
          _id: '$segmento',
          cantidad: { $sum: 1 }
        }
      }
    ];

    const grupos = await Customer.aggregate(pipeline);
    const segmentos = {
      recurrente: 0,
      nuevo: 0,
      en_riesgo: 0,
      inactivo: 0
    };

    grupos.forEach(g => {
      if (g._id && segmentos[g._id] !== undefined) {
        segmentos[g._id] = g.cantidad;
      }
    });

    return {
      tipo: 'segmentos',
      total_clientes: Object.values(segmentos).reduce((a, b) => a + b, 0),
      segmentos
    };
  }

  /**
   * Resumen de KPI del Dashboard con cálculo de variación frente al periodo anterior (RF-27)
   */
  static async resumenKpi(periodo = '30d') {
    const ahora = new Date();
    let dias = 30;
    if (periodo === '7d') dias = 7;
    else if (periodo === '90d') dias = 90;

    const fechaInicioActual = new Date(ahora.getTime() - dias * 24 * 60 * 60 * 1000);
    const fechaInicioPrevio = new Date(fechaInicioActual.getTime() - dias * 24 * 60 * 60 * 1000);

    const [ventasActual, ventasPrevio, gananciaActual, gananciaPrevio, pedidosPendientes, inventario, antiguedad] = await Promise.all([
      this.reporteVentas({ desde: fechaInicioActual, hasta: ahora }),
      this.reporteVentas({ desde: fechaInicioPrevio, hasta: fechaInicioActual }),
      this.reporteGanancia({ desde: fechaInicioActual, hasta: ahora }),
      this.reporteGanancia({ desde: fechaInicioPrevio, hasta: fechaInicioActual }),
      Order.countDocuments({ estado_flujo: ORDER_STATUS.PENDIENTE }),
      this.reporteInventario(),
      this.reporteAntiguedad()
    ]);

    const calcVar = (actual, previo) => {
      if (!previo || previo === 0) return actual > 0 ? 100 : 0;
      return Math.round(((actual - previo) / previo) * 10000) / 100;
    };

    // Sell-through global del periodo
    const sellThroughGlobal = inventario.publicadas > 0
      ? Math.round((ventasActual.total_prendas / inventario.publicadas) * 10000) / 100
      : 0;

    return {
      periodo_analizado: periodo,
      kpis: {
        ventas_totales: {
          valor: ventasActual.total_monto,
          variacion_porcentaje: calcVar(ventasActual.total_monto, ventasPrevio.total_monto)
        },
        ganancia_neta: {
          valor: gananciaActual.ganancia_neta,
          variacion_porcentaje: calcVar(gananciaActual.ganancia_neta, gananciaPrevio.ganancia_neta)
        },
        pedidos_pendientes: {
          valor: pedidosPendientes
        },
        prendas_disponibles: {
          valor: inventario.disponibles
        },
        sell_through: {
          valor_porcentaje: sellThroughGlobal
        },
        prendas_mas_60_dias: {
          valor: antiguedad.total_mas_60_dias
        }
      }
    };
  }

  /**
   * Exportación de reportes a CSV con BOM UTF-8 (TRD RF-21)
   */
  static async exportarCsv(tipo, filtros = {}) {
    const data = await this.generar(tipo, filtros);

    let headers = [];
    let rows = [];

    if (tipo === 'ventas') {
      headers = [
        { key: 'periodo', label: 'Periodo' },
        { key: 'total_ventas', label: 'Total Ventas (Bs)' },
        { key: 'prendas_vendidas', label: 'Prendas Vendidas' },
        { key: 'cantidad_pedidos', label: 'Cantidad Pedidos' }
      ];
      rows = data.serie;
    } else if (tipo === 'antiguedad') {
      headers = [
        { key: 'sku', label: 'SKU' },
        { key: 'titulo', label: 'Título' },
        { key: 'precio', label: 'Precio (Bs)' },
        { key: 'dias_en_stock', label: 'Días en Stock' }
      ];
      rows = data.lista_revision;
    } else if (tipo === 'sell_through') {
      headers = [
        { key: 'coleccion', label: 'Colección' },
        { key: 'total_publicadas', label: 'Total Publicadas' },
        { key: 'total_vendidas', label: 'Total Vendidas' },
        { key: 'sell_through_porcentaje', label: 'Sell-Through (%)' }
      ];
      rows = data.colecciones;
    } else {
      headers = [
        { key: 'parametro', label: 'Métrica' },
        { key: 'valor', label: 'Valor' }
      ];
      rows = Object.entries(data).map(([k, v]) => ({
        parametro: k,
        valor: typeof v === 'object' ? JSON.stringify(v) : v
      }));
    }

    return generateCsv(headers, rows);
  }

  /**
   * Importación de ventas históricas por CSV (RF-22)
   */
  static async importarVentas(csvContent) {
    const filas = parseCsv(csvContent);
    if (filas.length === 0) {
      throw new ValidationError('El archivo CSV está vacío o no contiene filas válidas');
    }

    let exitosas = 0;
    const fallidas = [];

    // Colección por defecto para prendas históricas importadas
    let colDefault = await Collection.findOne().populate('estilo_id');
    let tipoDefault = await GarmentType.findOne();

    for (const { fila, datos } of filas) {
      try {
        const sku = datos.sku?.toUpperCase().trim();
        const titulo = datos.titulo?.trim();
        const precio = Number(datos.precio);
        const costo = Number(datos.costo) || 0;
        const fechaVenta = datos.fecha ? new Date(datos.fecha) : new Date();

        if (!sku || !titulo || isNaN(precio) || precio <= 0) {
          throw new Error('Faltan campos obligatorios (sku, titulo, precio)');
        }

        let producto = await Product.findOne({ sku });
        if (!producto) {
          if (!colDefault || !tipoDefault) {
            throw new Error('Debe existir al menos una colección y tipo en el sistema antes de importar');
          }
          producto = await Product.create({
            sku,
            titulo,
            precio,
            costo,
            coleccion_id: colDefault._id,
            estilo_id: colDefault.estilo_id._id,
            tipo_id: tipoDefault._id,
            estado_stock: STOCK_STATUS.VENDIDA,
            estado_publicacion: PUB_STATUS.PUBLICADA,
            fecha_publicacion: fechaVenta,
            fecha_venta: fechaVenta
          });
        } else {
          producto.estado_stock = STOCK_STATUS.VENDIDA;
          producto.fecha_venta = fechaVenta;
          await producto.save();
        }

        // Crear orden importada
        const codigoOrden = await getNextOrderCode();
        await Order.create({
          codigo_orden: codigoOrden,
          cliente_id: new mongoose.Types.ObjectId(), // Identificador anónimo para clientes históricos
          items: [{
            product_id: producto._id,
            titulo: producto.titulo,
            sku: producto.sku,
            talla: producto.talla_etiqueta || '',
            precio_unitario: precio,
            costo_unitario: costo
          }],
          total: precio,
          estado_flujo: ORDER_STATUS.PAGADO,
          historial_estados: [{ estado: ORDER_STATUS.PAGADO, fecha: fechaVenta, actor: 'importacion_csv' }],
          fecha_pago: fechaVenta,
          origen: 'importado'
        });

        exitosas++;
      } catch (err) {
        fallidas.push({ fila, error: err.message });
      }
    }

    return {
      total_filas: filas.length,
      exitosas,
      fallidas_conteo: fallidas.length,
      errores: fallidas
    };
  }
}
