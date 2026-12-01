import { MAX_ASSISTANT_HISTORY_TURNS } from '@vintagitozzz/database/constants';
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

/** Últimos mensajes del hilo que viajan con la pregunta para que el asistente entienda repreguntas. */
export const recentHistory = (mensajes) =>
  mensajes.slice(-MAX_ASSISTANT_HISTORY_TURNS).map(({ autor, texto }) => ({ autor, texto }));

const LIST_ITEM = /^\s*(?:[-*•]|(\d+)[.)])\s+/;

/**
 * Markdown mínimo de las respuestas: párrafos separados por línea en blanco y listas con «- » o «1.».
 * Devuelve bloques de texto plano; ChatMessage los pinta con elementos de React, sin HTML crudo.
 */
export function messageBlocks(texto) {
  const blocks = [];
  for (const paragraph of texto.split(/\n{2,}/)) {
    let last = null;
    for (const line of paragraph.split('\n')) {
      const item = LIST_ITEM.exec(line);
      if (item && last?.type === 'list') last.items.push(line.slice(item[0].length));
      else if (item) blocks.push((last = { type: 'list', ordered: Boolean(item[1]), items: [line.slice(item[0].length)] }));
      else if (last?.type === 'paragraph') last.text += `\n${line}`;
      else blocks.push((last = { type: 'paragraph', text: line }));
    }
  }
  return blocks;
}

/** Trozos de una línea con las **negritas** marcadas, para pintarlas como <strong>. */
export const inlineParts = (text) =>
  text.split(/\*\*(.+?)\*\*/).map((part, index) => ({ text: part, strong: index % 2 === 1 }));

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

export function sectionForQuery(consulta) {
  const path = QUERY_SECTION_PATHS[consulta];
  return path === undefined ? null : ADMIN_SECTIONS.find((section) => section.path === path);
}
