import { env } from '@/lib/env';
import { ADMIN_SECTIONS } from '../shell/sections';

// Saludo fijo del wireframe P-12; abre todo hilo y no se guarda en el historial.
export const GREETING = { id: 'saludo', autor: 'asistente', texto: '¡Hola! Puedo ayudarte con productos, ventas y contenido.\n¿Qué necesitas revisar hoy?' };

const timeFormatter = new Intl.DateTimeFormat(env.locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const dayFormatter = new Intl.DateTimeFormat(env.locale, { day: 'numeric', month: 'short' });

const sameDay = (a, b) => a.toDateString() === b.toDateString();

export const isToday = (isoDate) => sameDay(new Date(isoDate), new Date());

export const formatTime = (isoDate) => timeFormatter.format(new Date(isoDate));

/** «Hoy», «Ayer» o la fecha corta, como en la lista de conversaciones del wireframe. */
export function formatDay(isoDate) {
  const date = new Date(isoDate);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (sameDay(date, new Date())) return 'Hoy';
  if (sameDay(date, yesterday)) return 'Ayer';
  return dayFormatter.format(date);
}

/**
 * Texto de la burbuja del asistente. Las consultas que sugiere ante una pregunta fuera del catálogo
 * (RF-24) van como líneas del mismo texto: el wireframe P-12 no dibuja una lista aparte (cambio 7).
 */
export function answerText({ texto, consultas_disponibles: suggestions }) {
  return [texto, ...(suggestions ?? []).map((query) => query.descripcion)].join('\n');
}

/** Sección del panel cuyo reporte respalda cada consulta del catálogo cerrado (se nombra en la lista de conversaciones). */
const QUERY_SECTION_PATHS = {
  ventas_periodo: 'finanzas',
  ganancia_periodo: 'finanzas',
  mas_vendidos: 'finanzas',
  sell_through: 'finanzas',
  dias_hasta_venta: 'finanzas',
  clientes_segmento: 'finanzas',
  pedidos_estado: 'finanzas',
  inventario_estado: 'inventario',
  inventario_antiguedad: 'inventario',
  prediccion_demanda: 'inventario',
  kpi_resumen: '',
};

const sectionByPath = (path) => ADMIN_SECTIONS.find((section) => section.path === path);

export function sectionForQuery(consulta) {
  const path = QUERY_SECTION_PATHS[consulta];
  return path === undefined ? null : sectionByPath(path);
}
