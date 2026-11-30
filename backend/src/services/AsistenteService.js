import config from '../config/env.js';
import { Order, Product, Customer, Style, SOLD_ORDER_STATES } from '@vintagitozzz/database';
import { AppError } from '../utils/AppError.js';
import { DAY_MS } from '../utils/time.js';

const AGE_BUCKET_LIMITS_DAYS = [30, 60];

const column = (etiqueta, formato = 'texto') => ({ etiqueta, formato });
const today = () => new Date().toISOString().slice(0, 10);
const daysBetween = (from, to) => Math.floor((new Date(to) - new Date(from)) / DAY_MS);
const percent = (part, total) => (total ? Math.round((part / total) * 100) : 0);

function median(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : Math.round((sorted[middle - 1] + sorted[middle]) / 2);
}

function countBy(items, keyOf) {
  const counts = new Map();
  items.forEach((item) => counts.set(keyOf(item), (counts.get(keyOf(item)) ?? 0) + 1));
  return counts;
}

function ageBucketLabel(days) {
  const [first, second] = AGE_BUCKET_LIMITS_DAYS;
  if (days <= first) return `0 a ${first} días`;
  if (days <= second) return `${first + 1} a ${second} días`;
  return `Más de ${second} días (revisar)`;
}

const priceFormatter = new Intl.NumberFormat('es-BO', {
  style: 'currency',
  currency: config.CURRENCY_CODE || 'BOB',
  currencyDisplay: 'symbol',
  maximumFractionDigits: 0,
});
const formatPrice = (amount) => priceFormatter.format(amount);

const formatValue = (value, formato) => {
  if (formato === 'moneda') return formatPrice(value);
  if (formato === 'porcentaje') return `${value} %`;
  return String(value);
};

function describe(query, filas) {
  if (!filas.length) return query.emptyText;
  const summary = filas
    .map((row) =>
      row
        .map((val, idx) => `${query.columnas[idx].etiqueta}: ${formatValue(val, query.columnas[idx].formato)}`)
        .join(', '),
    )
    .join('; ');
  return `${query.descripcion}. ${summary}.`;
}

const PERSONAL_DATA_PATTERN
  = /telefono|celular|whatsapp|correo|e-?mail|direccion|nombre|quien(es)? (me )?compr|datos personales/i;

function normalizeText(text) {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

const getOrderDates = (orders) =>
  orders.map((o) => (o.createdAt ? new Date(o.createdAt).toISOString() : null)).filter(Boolean).sort();

const historyPeriod = (orders) => {
  const [first] = getOrderDates(orders);
  return { desde: first ? first.slice(0, 10) : today(), hasta: today() };
};

class AsistenteService {
  constructor() {
    this._activo = undefined;
  }

  setActivo(activo) {
    this._activo = activo;
  }

  isActivo() {
    return this._activo !== undefined ? this._activo : config.FEATURE_ASISTENTE;
  }

  static CATALOGO = [
    {
      consulta: 'prediccion_demanda',
      descripcion: 'Demanda esperada por estilo y tipo de prenda',
      pattern: /predic|demanda|conviene traer|proximas semanas/,
      period: () => ({ desde: null, hasta: today() }),
      columnas: [column('Estilo'), column('Tipo'), column('Esperado', 'numero')],
      rows: () => [],
      emptyText: 'Todavía no hay una predicción entrenada. Entrénala desde Inventario para ver la demanda esperada.',
    },
    {
      consulta: 'ganancia_periodo',
      descripcion: 'Ganancia y prendas sin costo cargado',
      pattern: /gananc|utilidad|margen/,
      period: historyPeriod,
      columnas: [column('Ganancia', 'moneda'), column('Prendas sin costo', 'numero')],
      rows: (ctx) => {
        const items = ctx.soldItems();
        const withCost = items.filter((item) => item.costo_unitario !== null && item.costo_unitario !== undefined);
        const profit = withCost.reduce(
          (sum, item) => sum + (item.precio_unitario || 0) - (item.costo_unitario || 0),
          0,
        );
        return [[profit, items.length - withCost.length]];
      },
    },
    {
      consulta: 'sell_through',
      descripcion: 'Porcentaje vendido sobre publicado',
      pattern: /sell.?through|porcentaje vendido/,
      period: historyPeriod,
      columnas: [column('Estilo'), column('Sell-through', 'porcentaje')],
      rows: (ctx) => {
        const published = countBy(ctx.publishedProducts(), (p) => String(p.estilo_id));
        const sold = countBy(ctx.soldProducts(), (p) => String(p.estilo_id));
        return ctx.styles.map((s) => [
          s.nombre,
          percent(sold.get(String(s._id)) ?? 0, published.get(String(s._id)) ?? 0),
        ]);
      },
    },
    {
      consulta: 'dias_hasta_venta',
      descripcion: 'Mediana de días hasta la venta',
      pattern: /dias.*vend|tarda|demora/,
      period: historyPeriod,
      columnas: [column('Estilo'), column('Mediana de días', 'numero')],
      rows: (ctx) =>
        ctx.styles.map((style) => [
          style.nombre,
          median(
            ctx.soldProducts()
              .filter((p) => String(p.estilo_id) === String(style._id) && p.fecha_venta && p.fecha_publicacion)
              .map((p) => daysBetween(p.fecha_publicacion, p.fecha_venta)),
          ),
        ]),
    },
    {
      consulta: 'inventario_antiguedad',
      descripcion: 'Prendas disponibles por antigüedad y lista de revisión',
      pattern: /antig|sin vender|revision/,
      period: () => ({ desde: null, hasta: today() }),
      columnas: [column('Tramo'), column('Prendas', 'numero')],
      rows: (ctx) => {
        const counts = countBy(ctx.availableProducts(), (p) =>
          ageBucketLabel(daysBetween(p.fecha_publicacion || new Date(), new Date())),
        );
        return [...counts];
      },
    },
    {
      consulta: 'mas_vendidos',
      descripcion: 'Estilos más vendidos',
      pattern: /mas vendid|mejor(es)? vendid|\btop\b/,
      period: historyPeriod,
      columnas: [column('Estilo'), column('Prendas vendidas', 'numero')],
      rows: (ctx) =>
        [...countBy(ctx.soldProducts(), (p) => ctx.styleName(p.estilo_id))].sort((a, b) => b[1] - a[1]),
    },
    {
      consulta: 'clientes_segmento',
      descripcion: 'Cantidad de clientes por segmento',
      pattern: /cliente|segmento/,
      period: () => ({ desde: null, hasta: today() }),
      columnas: [column('Segmento'), column('Clientes', 'numero')],
      rows: (ctx) => [...countBy(ctx.customers, (c) => c.segmento || 'sin_segmento')],
    },
    {
      consulta: 'pedidos_estado',
      descripcion: 'Pedidos por estado y reservas activas',
      pattern: /pedido|reserva/,
      period: historyPeriod,
      columnas: [column('Estado'), column('Pedidos', 'numero')],
      rows: (ctx) => [
        ...countBy(ctx.orders, (o) => o.estado_flujo),
        ['reservas activas', ctx.reservedProducts().length],
      ],
    },
    {
      consulta: 'kpi_resumen',
      descripcion: 'Indicadores del dashboard',
      pattern: /resumen|kpi|indicador/,
      period: historyPeriod,
      columnas: [
        column('Ventas', 'moneda'),
        column('Pedidos pendientes', 'numero'),
        column('Prendas disponibles', 'numero'),
        column('Sell-through', 'porcentaje'),
      ],
      rows: (ctx) => [
        [
          ctx.salesAmount(),
          ctx.orders.filter((o) => o.estado_flujo === 'pendiente').length,
          ctx.availableProducts().length,
          ctx.overallSellThrough(),
        ],
      ],
    },
    {
      consulta: 'ventas_periodo',
      descripcion: 'Monto y cantidad de prendas vendidas',
      pattern: /venta|vendi|ingreso/,
      period: historyPeriod,
      columnas: [column('Prendas vendidas', 'numero'), column('Monto', 'moneda')],
      rows: (ctx) => [[ctx.soldItems().length, ctx.salesAmount()]],
    },
    {
      consulta: 'inventario_estado',
      descripcion: 'Prendas disponibles, reservadas y vendidas',
      pattern: /stock|inventario|disponible|prendas tengo/,
      period: () => ({ desde: null, hasta: today() }),
      columnas: [column('Estado'), column('Prendas', 'numero')],
      rows: (ctx) => [
        ['Disponibles', ctx.availableProducts().length],
        ['Reservadas', ctx.reservedProducts().length],
        ['Vendidas', ctx.soldProducts().length],
      ],
    },
  ];

  static availableQueries() {
    return AsistenteService.CATALOGO.map(({ consulta, descripcion }) => ({ consulta, descripcion }));
  }

  async responder(mensaje) {
    if (!this.isActivo()) {
      throw new AppError(503, 'IA_NO_DISPONIBLE', 'El asistente de IA esta temporalmente desactivado');
    }

    if (!mensaje || typeof mensaje !== 'string' || mensaje.trim().length === 0) {
      throw AppError.unprocessable('Escribe una pregunta para el asistente');
    }

    const text = normalizeText(mensaje);
    if (PERSONAL_DATA_PATTERN.test(text)) {
      return {
        texto: 'No puedo compartir datos personales de clientes. Puedo responder con cifras agregadas de estas consultas:',
        consulta: null,
        periodo: null,
        tabla: null,
        consultas_disponibles: AsistenteService.availableQueries(),
      };
    }

    const query = AsistenteService.CATALOGO.find((item) => item.pattern.test(text));
    if (!query) {
      return {
        texto: 'Esa pregunta está fuera de lo que puedo consultar. Estas son las consultas disponibles:',
        consulta: null,
        periodo: null,
        tabla: null,
        consultas_disponibles: AsistenteService.availableQueries(),
      };
    }

    const [orders, products, customers, styles] = await Promise.all([
      Order.find({}).lean(),
      Product.find({}).lean(),
      Customer.find({}).lean(),
      Style.find({}).lean(),
    ]);

    const publishedProducts = () => products.filter((p) => p.estado_publicacion === 'publicada');
    const soldOrders = () => orders.filter((o) => SOLD_ORDER_STATES.includes(o.estado_flujo));
    const soldItems = () => soldOrders().flatMap((o) => o.items || []);
    const soldProducts = () => publishedProducts().filter((p) => p.estado_stock === 'vendida');
    const availableProducts = () => publishedProducts().filter((p) => p.estado_stock === 'disponible');
    const reservedProducts = () => publishedProducts().filter((p) => p.estado_stock === 'reservada');
    const salesAmount = () => soldItems().reduce((sum, item) => sum + (item.precio_unitario || 0), 0);
    const overallSellThrough = () => percent(soldProducts().length, publishedProducts().length);
    const styleName = (styleId) => styles.find((s) => String(s._id) === String(styleId))?.nombre ?? String(styleId);

    const ctx = {
      orders,
      products,
      customers,
      styles,
      publishedProducts,
      soldOrders,
      soldItems,
      soldProducts,
      availableProducts,
      reservedProducts,
      salesAmount,
      overallSellThrough,
      styleName,
    };

    const filas = query.rows(ctx);
    return {
      texto: describe(query, filas),
      consulta: query.consulta,
      periodo: query.period(orders),
      tabla: filas.length ? { columnas: query.columnas, filas } : null,
    };
  }
}

export default new AsistenteService();
