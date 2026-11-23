// Índices del TRD v1.4 §3 más los que pidió la construcción (docs/BASE_DE_DATOS.md, «Índices»).
// Las colecciones se crean antes porque una transacción no debe crearlas al vuelo.
const EVENTS_TTL_SECONDS = 400 * 24 * 60 * 60;
const CATALOG = { estado_publicacion: 1, estado_stock: 1 };
const NEWEST = { fecha_publicacion: -1, sku: 1 };

export const INDEXES = {
  users: [{ name: 'email_unique', key: { email: 1 }, unique: true }],
  password_resets: [
    { name: 'user', key: { user_id: 1, createdAt: -1 } },
    { name: 'expiry_ttl', key: { expira_en: 1 }, expireAfterSeconds: 0 },
  ],
  refresh_tokens: [
    { name: 'token_unique', key: { token_hash: 1 }, unique: true },
    { name: 'user', key: { user_id: 1 } },
    { name: 'expiry_ttl', key: { expira_en: 1 }, expireAfterSeconds: 0 },
  ],
  styles: [
    { name: 'slug_unique', key: { slug: 1 }, unique: true },
    { name: 'previous_slugs', key: { slugs_previos: 1 } },
  ],
  collections: [
    { name: 'slug_unique', key: { slug: 1 }, unique: true },
    { name: 'previous_slugs', key: { slugs_previos: 1 } },
    { name: 'style', key: { estilo_id: 1, orden: 1 } },
  ],
  garment_types: [{ name: 'slug_unique', key: { slug: 1 }, unique: true }],
  products: [
    { name: 'sku_unique', key: { sku: 1 }, unique: true },
    { name: 'slug_unique', key: { slug: 1 }, unique: true },
    { name: 'catalog_newest', key: { ...CATALOG, ...NEWEST } },
    { name: 'catalog_price', key: { ...CATALOG, precio: 1, sku: 1 } },
    { name: 'catalog_style', key: { ...CATALOG, estilo_id: 1, ...NEWEST, precio: 1 } },
    { name: 'catalog_collection', key: { ...CATALOG, coleccion_id: 1, ...NEWEST } },
    { name: 'catalog_type_size', key: { ...CATALOG, tipo_id: 1, talla_etiqueta: 1, ...NEWEST } },
    {
      name: 'text_search',
      key: { titulo: 'text', descripcion: 'text' },
      weights: { titulo: 3, descripcion: 1 },
      default_language: 'spanish',
    },
    {
      name: 'expired_reservations',
      key: { reservado_hasta: 1 },
      partialFilterExpression: { estado_stock: 'reservada' },
    },
    {
      name: 'scheduled_publication',
      key: { publicar_en: 1 },
      partialFilterExpression: { estado_publicacion: 'programada' },
    },
    { name: 'featured', key: { 'destacado.orden': 1 }, partialFilterExpression: { 'destacado.orden': { $exists: true } } },
  ],
  customers: [
    { name: 'phone_unique', key: { telefono: 1 }, unique: true },
    { name: 'segment', key: { segmento: 1 } },
  ],
  orders: [
    { name: 'code_unique', key: { codigo_orden: 1 }, unique: true },
    { name: 'inbox', key: { estado_flujo: 1, createdAt: -1 } },
    { name: 'customer', key: { cliente_id: 1, createdAt: -1 } },
    { name: 'paid_at', key: { fecha_pago: 1 }, partialFilterExpression: { fecha_pago: { $exists: true } } },
    // Parcial: las ventas importadas no traen clave y no deben chocar entre sí (RF-22).
    {
      name: 'idempotency_unique',
      key: { idempotency_key: 1 },
      unique: true,
      partialFilterExpression: { idempotency_key: { $exists: true } },
    },
  ],
  documents: [
    { name: 'type_date', key: { tipo: 1, fecha_documento: -1 } },
    { name: 'order', key: { pedido_id: 1 }, partialFilterExpression: { pedido_id: { $type: 'objectId' } } },
    { name: 'product', key: { product_id: 1 }, partialFilterExpression: { product_id: { $type: 'objectId' } } },
  ],
  events: [{ name: 'created_ttl', key: { createdAt: 1 }, expireAfterSeconds: EVENTS_TTL_SECONDS }],
  social_posts: [
    { name: 'newest', key: { fecha: -1 } },
    {
      name: 'external_unique',
      key: { plataforma: 1, id_externo: 1 },
      unique: true,
      partialFilterExpression: { id_externo: { $type: 'string' } },
    },
  ],
  social_links: [{ name: 'order', key: { orden: 1 } }],
  site_content: [{ name: 'block_unique', key: { bloque: 1 }, unique: true }],
  forecasts: [{ name: 'newest', key: { fecha_entrenamiento: -1 } }],
  counters: [],
};

export async function up(db) {
  const existing = new Set((await db.listCollections({}, { nameOnly: true }).toArray()).map(({ name }) => name));
  for (const [name, indexes] of Object.entries(INDEXES)) {
    if (!existing.has(name)) await db.createCollection(name);
    if (indexes.length) await db.collection(name).createIndexes(indexes);
  }
}

// Solo quita índices: borrar colecciones perdería datos reales.
export async function down(db) {
  for (const [name, indexes] of Object.entries(INDEXES)) {
    for (const { name: index } of indexes) {
      await db.collection(name).dropIndex(index).catch(() => {});
    }
  }
}
