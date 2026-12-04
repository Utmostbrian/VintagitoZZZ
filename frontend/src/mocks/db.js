import catalogSeed from '@seed/catalog.json';
import siteSeed from '@seed/site.json';
import costsSeed from '@seed/costs.dev.json';
import ordersSeed from '@seed/orders.dev.json';
import usersSeed from '@seed/users.dev.json';
import documentsSeed from '@seed/documents.dev.json';
import { RESERVED_ORDER_STATES, SOLD_ORDER_STATES } from '@vintagitozzz/database/constants';

/**
 * Base de datos en memoria del mock. Reproduce las colecciones del TRD §3 a partir de los
 * seeds versionados para que el frontend funcione sin el Core API. Se reinicia al recargar.
 */
export const SOLD_STATES = new Set(SOLD_ORDER_STATES);
const RESERVED_STATES = new Set(RESERVED_ORDER_STATES);

const toId = (prefix, value) => `${prefix}-${value}`;

function buildTaxonomies() {
  const types = catalogSeed.tipos.map((type) => ({ _id: toId('typ', type.slug), ...type }));
  const styles = catalogSeed.estilos.map(({ colecciones: _collections, ...style }) => ({ _id: toId('sty', style.slug), activo: true, ...style }));
  const collections = catalogSeed.estilos.flatMap((style) =>
    style.colecciones.map((collection, index) => ({
      _id: toId('col', collection.slug),
      estilo_id: toId('sty', style.slug),
      orden: index + 1,
      activa: true,
      ...collection,
    })),
  );
  return { types, styles, collections };
}

function buildProducts(publishedAt) {
  return catalogSeed.productos.map((product) => ({
    _id: toId('prd', product.sku.toLowerCase()),
    ...product,
    costo: costsSeed.costos[product.sku] ?? null,
    tipo_id: toId('typ', product.tipo),
    estilo_id: toId('sty', product.estilo),
    coleccion_id: toId('col', product.coleccion),
    fecha_publicacion: publishedAt,
    fecha_venta: null,
    reservado_hasta: null,
    reservado_orden: null,
  }));
}

function applyOrderStock(products, orders) {
  const bySku = new Map(products.map((product) => [product.sku, product]));
  orders.forEach((order) => {
    order.items.forEach((item) => {
      const product = bySku.get(item.sku);
      if (!product) return;
      item.product_id = product._id;
      // Como al crear un pedido: el item congela el precio de compra de la prenda (TRD §5).
      item.costo_unitario = product.costo;
      if (SOLD_STATES.has(order.estado_flujo)) {
        product.estado_stock = 'vendida';
        product.fecha_venta = order.fecha_pago;
      } else if (RESERVED_STATES.has(order.estado_flujo)) {
        product.estado_stock = 'reservada';
        product.reservado_orden = order._id;
      }
    });
  });
}

export function createDatabase() {
  const publishedAt = '2026-10-01T12:00:00.000Z';
  const { types, styles, collections } = buildTaxonomies();
  const products = buildProducts(publishedAt);
  const orders = ordersSeed.pedidos.map((order) => ({
    _id: toId('ord', order.codigo_orden.toLowerCase()),
    historial_estados: [{ estado: order.estado_flujo, fecha: order.createdAt, actor: 'seed' }],
    ...order,
  }));
  applyOrderStock(products, orders);
  return {
    currency: catalogSeed.moneda,
    types,
    styles,
    collections,
    products,
    orders,
    customers: ordersSeed.clientes.map((customer) => ({ _id: customer.id, segmento: 'nuevo', ...customer })),
    users: structuredClone(usersSeed.usuarios),
    documents: structuredClone(documentsSeed.documentos),
    site: structuredClone(siteSeed),
    events: [],
    idempotency: new Map(),
    loginAttempts: new Map(),
    passwordResets: new Map(),
    passwords: new Map(),
    orderSequence: orders.length,
  };
}

export const db = createDatabase();

/** Reinicia el estado entre pruebas. */
export function resetDatabase() {
  Object.assign(db, createDatabase());
}
