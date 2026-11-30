import { z } from 'zod';
import config from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { AI_ROUTES, postToAiService } from './aiServiceClient.js';
import { QUERY_CATALOG, findQuery } from './assistant/queryCatalog.js';
import { resolveTaxonomyNames } from './productTaxonomy.js';

const PLAN_ATTEMPTS = 2;

const PERSONAL_DATA_PATTERN
  = /telefono|celular|whatsapp|correo|e-?mail|direccion|nombre|quien(es)? (me )?compr|datos personales/i;

const TEXTS = Object.freeze({
  personalData: 'No puedo compartir datos personales de clientes. Puedo responder con cifras agregadas de estas consultas:',
  outOfCatalog: 'Esa pregunta está fuera de lo que puedo consultar. Estas son las consultas disponibles:',
  emptyResult: 'No hay datos para esa consulta en el periodo indicado.',
  unknownTaxonomy: 'No encuentro en la tienda estos estilos, colecciones o tipos de prenda:',
  aiUnavailable: 'El asistente de IA no respondió a tiempo; la respuesta sale directamente de los reportes.',
});

const planSchema = z.object({
  consulta: z.enum(QUERY_CATALOG.map(({ consulta }) => consulta)).nullable(),
  parametros: z.record(z.string(), z.unknown()).default({}),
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

const priceFormatter = new Intl.NumberFormat(undefined, {
  style: 'currency',
  currency: config.CURRENCY_CODE,
  maximumFractionDigits: 0,
});

function formatValue(value, formato) {
  if (formato === 'moneda') return priceFormatter.format(value);
  if (formato === 'porcentaje') return `${value} %`;
  return String(value);
}

function describe(query, filas) {
  if (!filas.length) return query.emptyText ?? TEXTS.emptyResult;
  const summary = filas
    .map((row) => row.map((value, index) => {
      const { etiqueta, formato } = query.columnas[index];
      return `${etiqueta}: ${formatValue(value, formato)}`;
    }).join(', '))
    .join('; ');
  return `${query.descripcion}. ${summary}.`;
}

function parsePlan(response) {
  const plan = planSchema.safeParse(response);
  if (!plan.success) return null;
  if (plan.data.consulta === null) return { query: null };
  const query = findQuery(plan.data.consulta);
  const params = query.parametros.safeParse(plan.data.parametros);
  return params.success ? { query, params: params.data } : null;
}

async function planWithAi(pregunta, requestId) {
  for (let attempt = 1; attempt <= PLAN_ATTEMPTS; attempt += 1) {
    const response = await postToAiService(AI_ROUTES.plan, { pregunta, consultas: PLANNER_CATALOG }, { requestId });
    const plan = parsePlan(response);
    if (plan) return plan;
  }
  return { query: null };
}

function planByKeywords(pregunta) {
  const text = normalizeText(pregunta);
  const query = QUERY_CATALOG.find(({ pattern }) => pattern.test(text));
  return { query, params: query?.parametros.parse({}) };
}

/** RNF-09: si el servicio de IA no responde, se planifica por palabras clave y se avisa en la respuesta. */
async function planQuery(pregunta, requestId) {
  try {
    return await planWithAi(pregunta, requestId);
  } catch (error) {
    if (!isAiUnavailable(error)) throw error;
    return { ...planByKeywords(pregunta), aviso: TEXTS.aiUnavailable };
  }
}

async function writeAnswer({ pregunta, query, periodo, tabla, requestId }) {
  const response = await postToAiService(
    AI_ROUTES.answer,
    { pregunta, consulta: query.consulta, periodo, datos: tabla },
    { requestId },
  ).catch((error) => {
    if (!isAiUnavailable(error)) throw error;
    return null;
  });
  const answer = answerSchema.safeParse(response);
  if (answer.success) return { texto: answer.data.texto };
  return { texto: describe(query, tabla.filas), aviso: TEXTS.aiUnavailable };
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
   * Flujo del TRD §4.4: el servicio de IA elige una consulta del catálogo cerrado, se ejecuta con ReporteService
   * y el servicio redacta la respuesta con esas cifras agregadas. Al LLM nunca llegan datos personales (RNF-07).
   */
  async responder(mensaje, { requestId } = {}) {
    if (!this.isActivo()) {
      throw new AppError(503, 'IA_NO_DISPONIBLE', 'El asistente de IA esta temporalmente desactivado');
    }
    if (typeof mensaje !== 'string' || !mensaje.trim()) {
      throw AppError.unprocessable('Escribe una pregunta para el asistente');
    }
    if (PERSONAL_DATA_PATTERN.test(normalizeText(mensaje))) return limitation(TEXTS.personalData);

    const { query, params, aviso } = await planQuery(mensaje, requestId);
    if (!query) return { ...limitation(TEXTS.outOfCatalog), ...(aviso && { aviso }) };

    const periodo = query.period(params);
    const taxonomy = await resolveTaxonomyNames(params);
    if (taxonomy.unknown.length) {
      const texto = `${TEXTS.unknownTaxonomy} ${taxonomy.unknown.join(', ')}.`;
      return { texto, consulta: query.consulta, periodo, tabla: null, ...(aviso && { aviso }) };
    }

    const filas = await query.run({ ...params, ...taxonomy.ids });
    const tabla = { columnas: query.columnas, filas };
    const result = { consulta: query.consulta, periodo, tabla: filas.length ? tabla : null };
    if (aviso || !filas.length) return { texto: describe(query, filas), ...result, ...(aviso && { aviso }) };

    return { ...result, ...(await writeAnswer({ pregunta: mensaje, query, periodo, tabla, requestId })) };
  }
}

export default new AsistenteService();
