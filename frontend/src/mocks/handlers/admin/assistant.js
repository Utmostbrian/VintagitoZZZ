import { INVENTORY_AGE_BUCKETS_DAYS, INVENTORY_REVIEW_AFTER_DAYS } from '@vintagitozzz/database/constants';
import { createSuffixPriceFormatter } from '@vintagitozzz/database/suffix-price';
import { http, HttpResponse } from 'msw';
import { ROLES } from '@/context/AuthContext';
import { env } from '@/lib/env';
import { normalizeText } from '@/lib/text';
import { DAY_MS } from '@/lib/time';
import { db, SOLD_STATES } from '../../db';
import { apiPath, effectiveStock, errorResponse } from '../../http';
import { requireRole } from '../auth';

/**
 * POST /api/admin/asistente síncrono (TRD v1.4 4.4, RF-24). El Core API real pide al LLM que elija
 * una consulta del catálogo cerrado; el mock la elige por palabras clave y ejecuta la misma
 * agregación sobre db, así la cifra coincide con los datos del resto del mock.
 */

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

const styleName = (styleId) => db.styles.find((style) => style._id === styleId)?.nombre ?? styleId;
const publishedProducts = () => db.products.filter((product) => product.estado_publicacion === 'publicada');
const soldItems = () => db.orders.filter((order) => SOLD_STATES.has(order.estado_flujo)).flatMap((order) => order.items);
const soldProducts = () => publishedProducts().filter((product) => effectiveStock(product) === 'vendida');
const availableProducts = () => publishedProducts().filter((product) => effectiveStock(product) === 'disponible');
const reservedProducts = () => publishedProducts().filter((product) => effectiveStock(product) === 'reservada');
const salesAmount = () => soldItems().reduce((sum, item) => sum + item.precio_unitario, 0);
const overallSellThrough = () => percent(soldProducts().length, publishedProducts().length);

function historyPeriod() {
  const [first] = db.orders.map((order) => order.createdAt).sort();
  return { desde: first?.slice(0, 10) ?? today(), hasta: today() };
}

const snapshotPeriod = () => ({ desde: null, hasta: today() });

function byStyleRows(valueOf) {
  return db.styles.map((style) => [style.nombre, valueOf(style._id)]);
}

function ageBucketLabel(days) {
  const [first] = INVENTORY_AGE_BUCKETS_DAYS;
  if (days <= first) return `0 a ${first} días`;
  if (days <= INVENTORY_REVIEW_AFTER_DAYS) return `${first + 1} a ${INVENTORY_REVIEW_AFTER_DAYS} días`;
  return `Más de ${INVENTORY_REVIEW_AFTER_DAYS} días (revisar)`;
}

/** Catálogo cerrado de 11 consultas (TRD v1.4 4.4). `pattern` emula la clasificación del LLM. */
const QUERY_CATALOG = [
  {
    consulta: 'prediccion_demanda',
    descripcion: 'Demanda esperada por estilo y tipo de prenda',
    pattern: /predic|demanda|conviene traer|proximas semanas/,
    period: snapshotPeriod,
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
    rows: () => {
      const items = soldItems();
      const withCost = items.filter((item) => item.costo_unitario !== null);
      const profit = withCost.reduce((sum, item) => sum + item.precio_unitario - item.costo_unitario, 0);
      return [[profit, items.length - withCost.length]];
    },
  },
  {
    consulta: 'sell_through',
    descripcion: 'Porcentaje vendido sobre publicado',
    pattern: /sell.?through|porcentaje vendido/,
    period: historyPeriod,
    columnas: [column('Estilo'), column('Sell-through', 'porcentaje')],
    rows: () => {
      const published = countBy(publishedProducts(), (product) => product.estilo_id);
      const sold = countBy(soldProducts(), (product) => product.estilo_id);
      return byStyleRows((styleId) => percent(sold.get(styleId) ?? 0, published.get(styleId) ?? 0));
    },
  },
  {
    consulta: 'dias_hasta_venta',
    descripcion: 'Mediana de días hasta la venta',
    pattern: /dias.*vend|tarda|demora/,
    period: historyPeriod,
    columnas: [column('Estilo'), column('Mediana de días', 'numero')],
    rows: () =>
      byStyleRows((styleId) =>
        median(
          soldProducts()
            .filter((product) => product.estilo_id === styleId && product.fecha_venta)
            .map((product) => daysBetween(product.fecha_publicacion, product.fecha_venta)),
        ),
      ),
  },
  {
    consulta: 'inventario_antiguedad',
    descripcion: 'Prendas disponibles por antigüedad y lista de revisión',
    pattern: /antig|sin vender|revision/,
    period: snapshotPeriod,
    columnas: [column('Tramo'), column('Prendas', 'numero')],
    rows: () => [...countBy(availableProducts(), (product) => ageBucketLabel(daysBetween(product.fecha_publicacion, new Date())))],
  },
  {
    consulta: 'mas_vendidos',
    descripcion: 'Estilos más vendidos',
    pattern: /mas vendid|mejor(es)? vendid|\btop\b/,
    period: historyPeriod,
    columnas: [column('Estilo'), column('Prendas vendidas', 'numero')],
    rows: () =>
      [...countBy(soldProducts(), (product) => styleName(product.estilo_id))].sort((a, b) => b[1] - a[1]),
  },
  {
    consulta: 'clientes_segmento',
    descripcion: 'Cantidad de clientes por segmento',
    pattern: /cliente|segmento/,
    period: snapshotPeriod,
    columnas: [column('Segmento'), column('Clientes', 'numero')],
    rows: () => [...countBy(db.customers, (customer) => customer.segmento)],
  },
  {
    consulta: 'pedidos_estado',
    descripcion: 'Pedidos por estado y reservas activas',
    pattern: /pedido|reserva/,
    period: historyPeriod,
    columnas: [column('Estado'), column('Pedidos', 'numero')],
    rows: () => [
      ...countBy(db.orders, (order) => order.estado_flujo),
      ['reservas activas', reservedProducts().length],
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
    rows: () => [
      [
        salesAmount(),
        db.orders.filter((order) => order.estado_flujo === 'pendiente').length,
        availableProducts().length,
        overallSellThrough(),
      ],
    ],
  },
  {
    consulta: 'ventas_periodo',
    descripcion: 'Monto y cantidad de prendas vendidas',
    pattern: /venta|vendi|ingreso/,
    period: historyPeriod,
    columnas: [column('Prendas vendidas', 'numero'), column('Monto', 'moneda')],
    rows: () => [[soldItems().length, salesAmount()]],
  },
  {
    consulta: 'inventario_estado',
    descripcion: 'Prendas disponibles, reservadas y vendidas',
    pattern: /stock|inventario|disponible|prendas tengo/,
    period: snapshotPeriod,
    columnas: [column('Estado'), column('Prendas', 'numero')],
    rows: () => [
      ['Disponibles', availableProducts().length],
      ['Reservadas', reservedProducts().length],
      ['Vendidas', soldProducts().length],
    ],
  },
];

// RNF-07: el asistente nunca entrega datos de clientes individuales.
const PERSONAL_DATA_PATTERN = /telefono|celular|whatsapp|correo|e-?mail|direccion|nombre|quien(es)? (me )?compr|datos personales/;

const availableQueries = () => QUERY_CATALOG.map(({ consulta, descripcion }) => ({ consulta, descripcion }));

// Mismo formato que el Core API en las respuestas del asistente («10bs»), no el «Bs 10» del resto del panel.
const formatPrice = createSuffixPriceFormatter({ locale: env.locale, currency: env.currencyCode });

const formatValue = (value, formato) => {
  if (formato === 'moneda') return formatPrice(value);
  if (formato === 'porcentaje') return `${value} %`;
  return String(value);
};

function describe(query, filas) {
  if (!filas.length) return query.emptyText;
  const summary = filas
    .map((row) => row.map((value, index) => `${query.columnas[index].etiqueta}: ${formatValue(value, query.columnas[index].formato)}`).join(', '))
    .join('; ');
  return `${query.descripcion}. ${summary}.`;
}

const limitationAnswer = (texto) => ({ texto, consulta: null, periodo: null, tabla: null, consultas_disponibles: availableQueries() });

function answer(message) {
  const text = normalizeText(message);
  if (PERSONAL_DATA_PATTERN.test(text)) {
    return limitationAnswer(
      'No puedo compartir datos personales de clientes, pero sí cifras agregadas: ventas, ganancia, pedidos, inventario, prendas más vendidas o clientes por segmento.',
    );
  }
  const query = QUERY_CATALOG.find((item) => item.pattern.test(text));
  if (!query) {
    return limitationAnswer(
      'Eso no lo puedo responder con los datos de la tienda. Sí puedo ayudarte con ventas y ganancia, qué prendas tienes disponibles y cuánto tardan en venderse, qué estilos o tipos se venden más, la demanda esperada para las próximas semanas, pedidos y reservas, o tus clientes por segmento.',
    );
  }
  const filas = query.rows();
  return {
    texto: describe(query, filas),
    consulta: query.consulta,
    periodo: query.period(),
    tabla: filas.length ? { columnas: query.columnas, filas } : null,
  };
}

export const assistantHandlers = [
  http.post(apiPath('/api/admin/asistente'), async ({ request }) => {
    const denied = requireRole([ROLES.admin]);
    if (denied) return denied;
    const { mensaje } = await request.json();
    if (typeof mensaje !== 'string' || !mensaje.trim()) {
      return errorResponse(422, 'DATOS_INVALIDOS', 'Escribe una pregunta para el asistente');
    }
    return HttpResponse.json(answer(mensaje));
  }),
];
