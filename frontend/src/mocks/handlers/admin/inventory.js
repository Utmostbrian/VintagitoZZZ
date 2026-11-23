import { http, HttpResponse } from 'msw';
import { env } from '@/lib/env';
import { db } from '../../db';
import { apiPath, effectiveStock, errorResponse } from '../../http';
import { currentUser, requireRole } from '../auth';

/**
 * Sección Inventario del panel (TRD §4, «Endpoints del panel»): prendas, taxonomías, fotos y
 * predicción. El curador entra a todo salvo predicción y nunca recibe ni guarda el costo (TRD §5).
 */
const EDITORS = ['admin', 'curador'];
const ADMIN_ONLY = ['admin'];
const DEFAULT_PAGE_SIZE = 24;
const MAX_PAGE_SIZE = 60;
const PUBLICATION_STATES = ['borrador', 'programada', 'publicada'];
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const BYTES_PER_MB = 1024 * 1024;
const FORECAST_WEEKS = 4;
const WEEK_MS = 7 * 24 * 60 * 60_000;
const EDITABLE_FIELDS = [
  'titulo', 'descripcion', 'tipo_id', 'coleccion_id', 'talla_etiqueta', 'medidas_cm', 'condicion',
  'detalles_uso', 'precio', 'costo', 'estado_publicacion', 'publicar_en', 'destacado', 'imagenes',
];

const isAdmin = () => currentUser()?.rol === 'admin';
const invalid = (mensaje) => errorResponse(422, 'DATOS_INVALIDOS', mensaje);
const notFound = (what) => errorResponse(404, 'NO_ENCONTRADO', `${what} no existe`);

const slugify = (text) =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const pick = (source, fields) => Object.fromEntries(fields.filter((field) => field in source).map((field) => [field, source[field]]));

function toAdminProduct(product) {
  const visible = { ...product, estado_stock: effectiveStock(product) };
  if (!isAdmin()) delete visible.costo;
  return visible;
}

/** El siguiente SKU sigue el correlativo del inventario, con el mismo prefijo y relleno. */
function nextSku() {
  const highest = db.products.map((product) => product.sku).sort().at(-1);
  const [, prefix, digits] = highest.match(/^(.*?)(\d+)$/);
  return `${prefix}${String(Number(digits) + 1).padStart(digits.length, '0')}`;
}

function validateProduct(product) {
  if (!product.titulo?.trim()) return 'El nombre es obligatorio';
  if (!db.types.some((type) => type._id === product.tipo_id)) return 'Elige una categoría';
  if (!db.collections.some((collection) => collection._id === product.coleccion_id)) return 'Elige una colección';
  if (!(Number(product.precio) > 0)) return 'El precio debe ser mayor a cero';
  if (product.costo != null && !(Number(product.costo) >= 0)) return 'El costo no puede ser negativo';
  if (product.condicion != null && !(Number.isInteger(product.condicion) && product.condicion >= 1 && product.condicion <= 10)) {
    return 'El estado va de 1 a 10';
  }
  if (!PUBLICATION_STATES.includes(product.estado_publicacion)) return 'Estado de publicación inválido';
  if (product.estado_publicacion === 'programada' && !(Date.parse(product.publicar_en) > Date.now())) {
    return 'La fecha de publicación debe ser futura';
  }
  const featured = product.destacado;
  if (featured && !(Date.parse(featured.desde) <= Date.parse(featured.hasta))) return 'El destacado necesita desde y hasta en orden';
  return null;
}

/** Campos que fija el servidor: estilo de la colección, fecha de publicación y orden del destacado. */
function applyServerFields(product, previous = {}) {
  product.estilo_id = db.collections.find((collection) => collection._id === product.coleccion_id).estilo_id;
  if (product.estado_publicacion !== 'programada') product.publicar_en = null;
  if (product.estado_publicacion === 'publicada' && !product.fecha_publicacion) product.fecha_publicacion = new Date().toISOString();
  if (product.destacado && !product.destacado.orden) {
    const lastOrder = Math.max(0, ...db.products.map((item) => item.destacado?.orden ?? 0));
    product.destacado = { ...product.destacado, orden: previous.destacado?.orden ?? lastOrder + 1 };
  }
}

function inventorySummary() {
  const counts = { disponible: 0, reservada: 0, vendida: 0 };
  db.products.forEach((product) => {
    counts[effectiveStock(product)] += 1;
  });
  const unsoldValue = db.products
    .filter((product) => effectiveStock(product) !== 'vendida')
    .reduce((sum, product) => sum + product.precio, 0);
  return {
    total: db.products.length,
    disponibles: counts.disponible,
    reservadas: counts.reservada,
    agotados: counts.vendida,
    valor_inventario: unsoldValue,
  };
}

function listProducts(url) {
  const params = url.searchParams;
  const query = params.get('q')?.trim().toLowerCase() ?? '';
  const typeSlugs = params.get('tipo')?.split(',').filter(Boolean) ?? [];
  const typeIds = new Set(db.types.filter((type) => typeSlugs.includes(type.slug)).map((type) => type._id));
  const matches = db.products.filter(
    (product) =>
      (!query || `${product.titulo} ${product.sku}`.toLowerCase().includes(query)) &&
      (!typeSlugs.length || typeIds.has(product.tipo_id)),
  );
  const limit = Math.min(Number(params.get('limite')) || DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);
  const cursor = params.get('cursor');
  const start = cursor ? matches.findIndex((product) => product._id === cursor) + 1 : 0;
  const page = matches.slice(start, start + limit);
  return {
    items: page.map(toAdminProduct),
    total: matches.length,
    siguiente_cursor: start + limit < matches.length ? page.at(-1)._id : null,
    resumen: inventorySummary(),
  };
}

const productHandlers = [
  http.get(apiPath('/api/admin/productos'), ({ request }) => requireRole(EDITORS) ?? HttpResponse.json(listProducts(new URL(request.url)))),

  http.get(apiPath('/api/admin/productos/:id'), ({ params }) => {
    const denied = requireRole(EDITORS);
    if (denied) return denied;
    const product = db.products.find((item) => item._id === params.id);
    return product ? HttpResponse.json(toAdminProduct(product)) : notFound('La prenda');
  }),

  http.post(apiPath('/api/admin/productos/imagenes'), async ({ request }) => {
    const denied = requireRole(EDITORS);
    if (denied) return denied;
    const file = (await request.formData()).get('archivo');
    if (!IMAGE_TYPES.includes(file?.type)) return errorResponse(415, 'TIPO_NO_ADMITIDO', 'Solo se admiten fotos JPEG, PNG o WebP');
    if (file.size > env.uploadMaxMb * BYTES_PER_MB) {
      return errorResponse(413, 'ARCHIVO_GRANDE', `La foto supera ${env.uploadMaxMb} MB`);
    }
    // shortcut: el mock no sube a Cloudinary, así que la foto nueva no se ve en dev; con el Core API sí.
    return HttpResponse.json({ public_id: `products/${crypto.randomUUID()}` }, { status: 201 });
  }),

  http.post(apiPath('/api/admin/productos'), async ({ request }) => {
    const denied = requireRole(EDITORS);
    if (denied) return denied;
    const fields = pick(await request.json(), EDITABLE_FIELDS);
    const product = { imagenes: [], destacado: null, fecha_publicacion: null, fecha_venta: null, ...fields };
    product.costo = isAdmin() ? (fields.costo ?? null) : null;
    const error = validateProduct(product);
    if (error) return invalid(error);
    product.sku = nextSku();
    product._id = `prd-${product.sku.toLowerCase()}`;
    product.slug = `${slugify(product.titulo)}-${product.sku.toLowerCase()}`;
    Object.assign(product, { estado_stock: 'disponible', reservado_hasta: null, reservado_orden: null });
    applyServerFields(product);
    db.products.push(product);
    return HttpResponse.json(toAdminProduct(product), { status: 201 });
  }),

  http.patch(apiPath('/api/admin/productos/:id'), async ({ params, request }) => {
    const denied = requireRole(EDITORS);
    if (denied) return denied;
    const current = db.products.find((item) => item._id === params.id);
    if (!current) return notFound('La prenda');
    const changes = pick(await request.json(), isAdmin() ? EDITABLE_FIELDS : EDITABLE_FIELDS.filter((field) => field !== 'costo'));
    const updated = { ...current, ...changes };
    const error = validateProduct(updated);
    if (error) return invalid(error);
    applyServerFields(updated, current);
    Object.assign(current, updated);
    return HttpResponse.json(toAdminProduct(current));
  }),

  http.delete(apiPath('/api/admin/productos/:id'), ({ params }) => {
    const denied = requireRole(EDITORS);
    if (denied) return denied;
    const index = db.products.findIndex((item) => item._id === params.id);
    if (index < 0) return notFound('La prenda');
    const inOrder = db.orders.some((order) => order.items.some((item) => item.product_id === params.id));
    if (inOrder) return errorResponse(409, 'EN_USO', 'La prenda está en un pedido y no se puede eliminar');
    db.products.splice(index, 1);
    return new HttpResponse(null, { status: 204 });
  }),
];

/**
 * CRUD de una taxonomía. `usedBy` lista qué colecciones apuntan a ella: si alguna la usa, borrarla
 * responde 409 (TRD §4). El slug nace del nombre y no cambia al renombrar, así los enlaces siguen vivos (RF-16).
 */
function taxonomyHandlers({ path, collection, prefix, label, fields, required, usedBy, onUpdated = () => {} }) {
  const items = () => db[collection];
  const missingField = (item) => required.find((field) => !String(item[field] ?? '').trim());
  return [
    http.get(apiPath(path), () => requireRole(EDITORS) ?? HttpResponse.json(items())),

    http.post(apiPath(path), async ({ request }) => {
      const denied = requireRole(EDITORS);
      if (denied) return denied;
      const item = pick(await request.json(), fields);
      const missing = missingField(item);
      if (missing) return invalid(`Falta ${missing}`);
      const slug = slugify(item.nombre);
      if (items().some((existing) => existing.slug === slug)) return errorResponse(409, 'DUPLICADO', `Ya existe ${label} con ese nombre`);
      const created = { _id: `${prefix}-${slug}`, slug, orden: items().length + 1, ...item };
      items().push(created);
      return HttpResponse.json(created, { status: 201 });
    }),

    http.patch(apiPath(`${path}/:id`), async ({ params, request }) => {
      const denied = requireRole(EDITORS);
      if (denied) return denied;
      const current = items().find((item) => item._id === params.id);
      if (!current) return notFound(label);
      const updated = { ...current, ...pick(await request.json(), fields) };
      const missing = missingField(updated);
      if (missing) return invalid(`Falta ${missing}`);
      Object.assign(current, updated);
      onUpdated(current);
      return HttpResponse.json(current);
    }),

    http.delete(apiPath(`${path}/:id`), ({ params }) => {
      const denied = requireRole(EDITORS);
      if (denied) return denied;
      const index = items().findIndex((item) => item._id === params.id);
      if (index < 0) return notFound(label);
      const inUse = usedBy.some(({ collection: source, field }) => db[source].some((item) => item[field] === params.id));
      if (inUse) return errorResponse(409, 'EN_USO', `No se puede borrar ${label}: tiene prendas o colecciones`);
      items().splice(index, 1);
      return new HttpResponse(null, { status: 204 });
    }),
  ];
}

/** La prenda hereda el estilo de su colección (applyServerFields), así que lo sigue al cambiar. */
function syncProductStyles(collection) {
  db.products.filter((product) => product.coleccion_id === collection._id).forEach((product) => {
    product.estilo_id = collection.estilo_id;
  });
}

/** Semana a la que pertenece una venta, contada hacia atrás desde la última venta registrada. */
const weeksBefore = (date, anchor) => Math.floor((anchor - Date.parse(date)) / WEEK_MS);

/**
 * Predicción por promedio móvil de 4 semanas (TRD 4.4). El historial del seed tiene menos de
 * ML_MIN_SEMANAS, así que el servicio real también devolvería origen «promedio_movil». La ventana
 * se cuenta desde la última venta para que el seed, que es fijo, siempre tenga datos.
 */
function buildForecast() {
  const sold = db.products.filter((product) => product.fecha_venta);
  const anchor = Math.max(...sold.map((product) => Date.parse(product.fecha_venta)));
  const groups = new Map();
  sold.forEach((product) => {
    const week = weeksBefore(product.fecha_venta, anchor);
    if (week >= FORECAST_WEEKS) return;
    const key = `${product.estilo_id}|${product.tipo_id}`;
    const weekly = groups.get(key) ?? Array(FORECAST_WEEKS).fill(0);
    weekly[week] += 1;
    groups.set(key, weekly);
  });
  const predicciones = [...groups].flatMap(([key, weekly]) => {
    const [estilo_id, tipo_id] = key.split('|');
    const esperado = Math.round((weekly.reduce((sum, count) => sum + count, 0) / FORECAST_WEEKS) * 10) / 10;
    return Array.from({ length: FORECAST_WEEKS }, (_, index) => ({
      estilo_id,
      tipo_id,
      semana: new Date(anchor + (index + 1) * WEEK_MS).toISOString(),
      esperado,
      minimo: Math.min(...weekly),
      maximo: Math.max(...weekly),
    }));
  });
  return { fecha_entrenamiento: new Date().toISOString(), origen: 'promedio_movil', semanas_usadas: FORECAST_WEEKS, predicciones };
}

let latestForecast = null;

const forecastHandlers = [
  http.get(apiPath('/api/admin/predicciones'), () => {
    const denied = requireRole(ADMIN_ONLY);
    if (denied) return denied;
    latestForecast ??= buildForecast();
    return HttpResponse.json(latestForecast);
  }),

  http.post(apiPath('/api/admin/predicciones/entrenar'), () => {
    const denied = requireRole(ADMIN_ONLY);
    if (denied) return denied;
    latestForecast = buildForecast();
    return HttpResponse.json({ estado: 'en_proceso' }, { status: 202 });
  }),
];

export const inventoryHandlers = [
  ...productHandlers,
  ...taxonomyHandlers({
    path: '/api/admin/estilos',
    collection: 'styles',
    prefix: 'sty',
    label: 'el estilo',
    fields: ['nombre', 'descripcion', 'imagen', 'activo', 'orden'],
    required: ['nombre'],
    usedBy: [{ collection: 'products', field: 'estilo_id' }, { collection: 'collections', field: 'estilo_id' }],
  }),
  ...taxonomyHandlers({
    path: '/api/admin/colecciones',
    collection: 'collections',
    prefix: 'col',
    label: 'la colección',
    fields: ['nombre', 'estilo_id', 'portada', 'fecha_lanzamiento', 'activa', 'orden'],
    required: ['nombre', 'estilo_id'],
    usedBy: [{ collection: 'products', field: 'coleccion_id' }],
    onUpdated: syncProductStyles,
  }),
  ...taxonomyHandlers({
    path: '/api/admin/tipos',
    collection: 'types',
    prefix: 'typ',
    label: 'el tipo de prenda',
    fields: ['nombre', 'orden'],
    required: ['nombre'],
    usedBy: [{ collection: 'products', field: 'tipo_id' }],
  }),
  ...forecastHandlers,
];
