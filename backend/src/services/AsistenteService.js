import { createSuffixPriceFormatter } from '@vintagitozzz/database/suffix-price';
import { z } from 'zod';
import config from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { AI_ROUTES, postToAiService } from './aiServiceClient.js';
import { QUERY_CATALOG, findQuery } from './assistant/queryCatalog.js';
import { resolveTaxonomyNames } from './productTaxonomy.js';

const PLAN_ATTEMPTS = 2;
// Consultas de apoyo que el plan puede sumar a la principal (p. ej. más vendidos + demanda para recomendar).
const MAX_SUPPORTING_QUERIES = 2;

const PERSONAL_DATA_PATTERN
  = /telefono|celular|whatsapp|correo|e-?mail|direccion|nombre|quien(es)? (me )?compr|datos personales/i;

const TEXTS = Object.freeze({
  personalData: 'No puedo compartir datos personales de clientes, pero sí cifras agregadas: ventas, ganancia, '
    + 'pedidos, inventario, prendas más vendidas o clientes por segmento.',
  outOfCatalog: 'Eso no lo puedo responder con los datos de la tienda. Sí puedo ayudarte con ventas y ganancia, '
    + 'qué prendas tienes disponibles y cuánto tardan en venderse, qué estilos o tipos se venden más, la demanda '
    + 'esperada para las próximas semanas, pedidos y reservas, o tus clientes por segmento.',
  emptyResult: 'No hay datos para esa consulta en el periodo indicado.',
  unknownTaxonomy: 'No encuentro en la tienda estos estilos, colecciones o tipos de prenda:',
  aiUnavailable: 'El asistente de IA no respondió a tiempo; la respuesta sale directamente de los reportes.',
});

const queryName = z.enum(QUERY_CATALOG.map(({ consulta }) => consulta));
const planStepSchema = z.object({ consulta: queryName, parametros: z.record(z.string(), z.unknown()).default({}) });
const planSchema = planStepSchema.extend({
  consulta: queryName.nullable(),
  adicionales: z.array(planStepSchema).max(MAX_SUPPORTING_QUERIES).default([]),
});
const answerSchema = z.object({ texto: z.string().trim().min(1) });

const PLANNER_CATALOG = QUERY_CATALOG.map(({ consulta, parametros }) => ({
  nombre: consulta,
  parametros: z.toJSONSchema(parametros),
}));

const AVAILABLE_QUERIES = QUERY_CATALOG.map(({ consulta, descripcion }) => ({ consulta, descripcion }));

const isAiUnavailable = (error) => error instanceof AppError && error.code === 'IA_NO_DISPONIBLE';

const normalizeText = (text) => text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const limitation = (texto) => ({
  texto, consulta: null, periodo: null, tabla: null, consultas_disponibles: AVAILABLE_QUERIES,
});

const formatPrice = createSuffixPriceFormatter({ locale: config.STORE_LOCALE, currency: config.CURRENCY_CODE });

// Un dato que falta (p. ej. una prenda sin precio de compra) se escribe «—», nunca como un 0 inventado.
const MISSING_VALUE = '—';

function formatValue(value, formato) {
  if (value == null) return MISSING_VALUE;
  if (formato === 'moneda') return formatPrice(value);
  if (formato === 'porcentaje') return `${value} %`;
  return String(value);
}

const formatRow = (row, columnas, separator) => row
  .map((value, index) => formatValue(value, columnas[index].formato)).join(separator);

/** Lista de prendas que respalda un conteo, una por línea y con el total al cierre. */
function describeDetail({ descripcion, columnas, filas, total }) {
  const shown = filas.length < total ? ` (se muestran ${filas.length})` : '';
  return [`${descripcion}:`, ...filas.map((row) => `- ${formatRow(row, columnas, ' · ')}`), `Total: ${total}${shown}.`]
    .join('\n');
}

function describe({ query, tabla }) {
  if (!tabla) return query.emptyText ?? TEXTS.emptyResult;
  const summary = tabla.filas
    .map((row) => row.map((value, index) => {
      const { etiqueta, formato } = query.columnas[index];
      return `${etiqueta}: ${formatValue(value, formato)}`;
    }).join(', '))
    .join('; ');
  const text = `${query.descripcion}. ${summary}.`;
  return tabla.detalle?.filas.length ? `${text}\n\n${describeDetail(tabla.detalle)}` : text;
}

const describeAll = (results) => results.map(describe).join('\n\n');

function parseStep({ consulta, parametros }) {
  const query = findQuery(consulta);
  const params = query.parametros.safeParse(parametros);
  return params.success ? { query, params: params.data } : null;
}

/** Una consulta de apoyo inválida se descarta; la principal inválida invalida el plan. */
function parsePlan(response) {
  const plan = planSchema.safeParse(response);
  if (!plan.success) return null;
  if (plan.data.consulta === null) return { steps: [] };
  const main = parseStep(plan.data);
  return main && { steps: [main, ...plan.data.adicionales.map(parseStep).filter(Boolean)] };
}

// en-CA formatea la fecha como AAAA-MM-DD.
const storeDayFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: config.STORE_TIME_ZONE });

async function planWithAi(pregunta, historial, requestId) {
  const body = {
    pregunta, historial, consultas: PLANNER_CATALOG, hoy: storeDayFormatter.format(new Date()),
    zona_horaria: config.STORE_TIME_ZONE,
  };
  for (let attempt = 1; attempt <= PLAN_ATTEMPTS; attempt += 1) {
    const response = await postToAiService(AI_ROUTES.plan, body, { requestId });
    const plan = parsePlan(response);
    if (plan) return plan;
  }
  return { steps: [], invalid: true };
}

function planByKeywords(pregunta) {
  const text = normalizeText(pregunta);
  const query = QUERY_CATALOG.find(({ pattern }) => pattern.test(text));
  return { steps: query ? [{ query, params: query.parametros.parse({}) }] : [] };
}

/** RNF-09: si el servicio de IA no responde, se planifica por palabras clave y se avisa en la respuesta. */
async function planQuery(pregunta, historial, requestId) {
  try {
    return await planWithAi(pregunta, historial, requestId);
  } catch (error) {
    if (!isAiUnavailable(error)) throw error;
    return { ...planByKeywords(pregunta), aviso: TEXTS.aiUnavailable };
  }
}

async function runStep({ query, params }) {
  const periodo = query.period(params);
  const taxonomy = await resolveTaxonomyNames(params);
  if (taxonomy.unknown.length) return { query, periodo, unknown: taxonomy.unknown };
  const filters = { ...params, ...taxonomy.ids };
  const [filas, detalle] = await Promise.all([query.run(filters), query.detail?.(filters)]);
  const tabla = filas.length ? { columnas: query.columnas, filas, ...(detalle && { detalle }) } : null;
  return { query, periodo, tabla };
}

// Montos ya escritos para el redactor («100bs»): así el LLM los copia tal cual y no inventa otro formato.
const formatMoneyCells = ({ columnas, filas }) => filas
  .map((row) => row.map((value, index) => (columnas[index].formato === 'moneda' && value != null ? formatPrice(value) : value)));

function answerData({ query, tabla }) {
  if (!tabla) return { sin_datos: query.emptyText ?? TEXTS.emptyResult };
  const { detalle } = tabla;
  return {
    ...tabla,
    filas: formatMoneyCells(tabla),
    ...(detalle && { detalle: { ...detalle, filas: formatMoneyCells(detalle) } }),
  };
}

/** El servicio de IA redacta; si no responde, se usa `fallback` con el aviso de RNF-09. */
async function writeAnswer({ pregunta, historial, results, requestId }, fallback) {
  const [main, ...supporting] = results;
  const body = {
    pregunta,
    historial,
    moneda: config.CURRENCY_CODE,
    consultas_disponibles: AVAILABLE_QUERIES.map(({ descripcion }) => descripcion),
    consulta: main?.query.consulta ?? null,
    periodo: main?.periodo ?? null,
    datos: main ? answerData(main) : null,
    complementos: supporting.map((result) => ({
      consulta: result.query.consulta, periodo: result.periodo, datos: answerData(result),
    })),
  };
  const response = await postToAiService(AI_ROUTES.answer, body, { requestId }).catch((error) => {
    if (!isAiUnavailable(error)) throw error;
    return null;
  });
  const answer = answerSchema.safeParse(response);
  if (answer.success) return { texto: answer.data.texto };
  return { texto: fallback, aviso: TEXTS.aiUnavailable };
}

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

  /**
   * Flujo del TRD §4.4: el servicio de IA elige una consulta del catálogo cerrado (y hasta dos de apoyo), se ejecutan
   * con ReporteService y el servicio redacta la respuesta con esos datos y el historial reciente del chat.
   * Al LLM nunca llegan datos personales (RNF-07).
   */
  async responder(mensaje, { historial = [], requestId } = {}) {
    if (!this.isActivo()) {
      throw new AppError(503, 'IA_NO_DISPONIBLE', 'El asistente de IA esta temporalmente desactivado');
    }
    if (typeof mensaje !== 'string' || !mensaje.trim()) {
      throw AppError.unprocessable('Escribe una pregunta para el asistente');
    }
    if (PERSONAL_DATA_PATTERN.test(normalizeText(mensaje))) return limitation(TEXTS.personalData);

    const { steps, invalid, aviso } = await planQuery(mensaje, historial, requestId);
    const context = { pregunta: mensaje, historial, requestId };
    if (!steps.length) {
      // Sin consulta relacionada el servicio igual redacta: explica una repregunta o dice qué sí puede responder.
      if (invalid || aviso) return { ...limitation(TEXTS.outOfCatalog), ...(aviso && { aviso }) };
      const answer = await writeAnswer({ ...context, results: [] }, TEXTS.outOfCatalog);
      return { ...limitation(TEXTS.outOfCatalog), ...answer };
    }

    const [main, ...extras] = await Promise.all(steps.map(runStep));
    if (main.unknown) {
      const texto = `${TEXTS.unknownTaxonomy} ${main.unknown.join(', ')}.`;
      return { texto, consulta: main.query.consulta, periodo: main.periodo, tabla: null, ...(aviso && { aviso }) };
    }
    const results = [main, ...extras.filter((result) => !result.unknown)];
    const response = { consulta: main.query.consulta, periodo: main.periodo, tabla: main.tabla };
    if (aviso || !results.some(({ tabla }) => tabla)) {
      return { texto: describeAll(results), ...response, ...(aviso && { aviso }) };
    }
    return { ...response, ...(await writeAnswer({ ...context, results }, describeAll(results))) };
  }
}

export default new AsistenteService();
