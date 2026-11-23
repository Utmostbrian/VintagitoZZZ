/**
 * Consultas de referencia del catálogo, los jobs y el panel con el orden que usa el frontend
 * (mocks/handlers/catalog.js: novedad, precio_asc y precio_desc, con el SKU como desempate).
 * Cada una debe resolverse con índice: sin COLLSCAN ni SORT en memoria (TRD v1.4 §3).
 */
const VISIBLE = { estado_publicacion: 'publicada', estado_stock: { $in: ['disponible', 'reservada'] } };
const NEWEST = { fecha_publicacion: -1, sku: 1 };

export const queryPlans = ({ styleId, collectionId, typeId, now = new Date() }) => [
  { name: 'catálogo por novedad', collection: 'products', filter: VISIBLE, sort: NEWEST },
  { name: 'catálogo por precio ascendente', collection: 'products', filter: VISIBLE, sort: { precio: 1, sku: 1 } },
  { name: 'catálogo por precio descendente', collection: 'products', filter: VISIBLE, sort: { precio: -1, sku: -1 } },
  {
    name: 'estilo con rango de precio',
    collection: 'products',
    filter: { ...VISIBLE, estilo_id: { $in: [styleId] }, precio: { $gte: 30, $lte: 120 } },
    sort: NEWEST,
  },
  { name: 'colección', collection: 'products', filter: { ...VISIBLE, coleccion_id: collectionId }, sort: NEWEST },
  {
    name: 'tipo y talla',
    collection: 'products',
    filter: { ...VISIBLE, tipo_id: { $in: [typeId] }, talla_etiqueta: { $in: ['M', 'L'] } },
    sort: NEWEST,
  },
  { name: 'destacados', collection: 'products', filter: { 'destacado.orden': { $exists: true } }, sort: { 'destacado.orden': 1 } },
  {
    name: 'job: reservas vencidas',
    collection: 'products',
    filter: { estado_stock: 'reservada', reservado_hasta: { $lt: now } },
  },
  {
    name: 'job: publicación programada',
    collection: 'products',
    filter: { estado_publicacion: 'programada', publicar_en: { $lte: now } },
  },
  { name: 'bandeja de pedidos', collection: 'orders', filter: { estado_flujo: 'pendiente' }, sort: { createdAt: -1 } },
  {
    name: 'ventas por periodo',
    collection: 'orders',
    filter: { fecha_pago: { $gte: new Date(now.getTime() - 30 * 86_400_000), $lt: now } },
  },
  { name: 'idempotencia', collection: 'orders', filter: { idempotency_key: 'clave-de-prueba' } },
  {
    name: 'gastos por periodo',
    collection: 'documents',
    filter: { monto: { $gt: 0 }, fecha_documento: { $gte: new Date(now.getTime() - 30 * 86_400_000), $lt: now } },
    sort: { fecha_documento: 1 },
  },
];

const BLOCKING_STAGES = new Set(['COLLSCAN', 'SORT']);

/** Etapas prohibidas del plan ganador de un explain('executionStats'). */
export function blockingStages(explain) {
  const found = [];
  const visit = (stage) => {
    if (!stage) return;
    if (BLOCKING_STAGES.has(stage.stage)) found.push(stage.stage);
    visit(stage.inputStage);
    (stage.inputStages ?? []).forEach(visit);
  };
  const { winningPlan } = explain.queryPlanner;
  visit(winningPlan.queryPlan ?? winningPlan);
  return found;
}

/** Ejecuta cada consulta de referencia con explain y devuelve las que no usan índice. */
export async function checkQueryPlans(db, ids) {
  const results = [];
  for (const plan of queryPlans(ids)) {
    const cursor = db.collection(plan.collection).find(plan.filter);
    if (plan.sort) cursor.sort(plan.sort);
    const stages = blockingStages(await cursor.explain('executionStats'));
    results.push({ name: plan.name, ok: !stages.length, stages });
  }
  return results;
}
