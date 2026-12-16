import { PHONE_DIGITS_PATTERN, PHONE_FORMAT_MESSAGE } from '@vintagitozzz/database/constants';
import { normalizePhone } from '@vintagitozzz/database/phone';
import { http, HttpResponse } from 'msw';
import { env } from '@/lib/env';
import { db } from '../db';
import { apiPath, effectiveStock, errorResponse, whatsappChatUrl } from '../http';

function validateOrder(body) {
  const missing = [];
  if (!Array.isArray(body?.ids) || !body.ids.length) missing.push('ids');
  if (!body?.nombre?.trim()) missing.push('nombre');
  if (!PHONE_DIGITS_PATTERN.test(normalizePhone(String(body?.telefono ?? '')))) missing.push('telefono');
  if (body?.consentimiento?.aceptado !== true) missing.push('consentimiento');
  return missing;
}

export function nextOrderCode() {
  db.orderSequence += 1;
  return `ORD-${new Date().getFullYear()}-${800 + db.orderSequence}`;
}

/** Mensaje de TRD 4.3: código, prendas con talla y total; sin teléfono ni datos personales. */
function buildWhatsappMessage(firstName, code, items, total) {
  const lines = items.map((item) => (item.talla ? `${item.titulo} (${item.talla})` : item.titulo)).join(', ');
  return `Hola, soy ${firstName}. Pedido ${code}: ${lines}. Total: ${total}.`;
}

function upsertCustomer({ nombre, telefono, consentimiento, utm }) {
  let customer = db.customers.find((item) => item.telefono === telefono);
  if (!customer) {
    customer = { _id: `cli-${telefono}`, nombre, telefono, consentimiento, origen_utm: utm ?? null, segmento: 'nuevo' };
    db.customers.push(customer);
  }
  return customer;
}

/** Como orderItemFrom del Core API: el item congela precio y costo de la prenda al crear el pedido (TRD §5). */
export const orderItemFrom = (product) => ({
  product_id: product._id,
  titulo: product.titulo,
  sku: product.sku,
  talla: product.talla_etiqueta,
  precio_unitario: product.precio,
  costo_unitario: product.costo,
});

/** Reserva todo o nada (RF-11): primero verifica cada prenda y solo después escribe. */
function reserveProducts(ids, orderId, until) {
  const products = ids.map((id) => db.products.find((product) => product._id === id));
  const unavailable = ids.filter(
    (id, index) => products[index]?.estado_publicacion !== 'publicada' || effectiveStock(products[index]) !== 'disponible',
  );
  if (unavailable.length) return { unavailable };
  products.forEach((product) => {
    Object.assign(product, { estado_stock: 'reservada', reservado_hasta: until, reservado_orden: orderId });
  });
  return { products };
}

export const orderHandlers = [
  http.post(apiPath('/api/pedidos'), async ({ request }) => {
    const idempotencyKey = request.headers.get('Idempotency-Key');
    if (!idempotencyKey) return errorResponse(422, 'DATOS_INVALIDOS', 'Falta la cabecera Idempotency-Key');
    const existing = db.idempotency.get(idempotencyKey);
    if (existing) return HttpResponse.json(existing, { status: 200 });

    const body = await request.json();
    const missing = validateOrder(body);
    if (missing.length) {
      const message = missing.includes('telefono') ? PHONE_FORMAT_MESSAGE : 'Faltan datos del pedido';
      return errorResponse(422, 'DATOS_INVALIDOS', message, { campos: missing });
    }

    const orderId = `ord-${crypto.randomUUID()}`;
    const until = new Date(Date.now() + env.mockReservationMinutes * 60_000).toISOString();
    const reservation = reserveProducts([...new Set(body.ids)], orderId, until);
    if (reservation.unavailable) {
      return errorResponse(409, 'NO_DISPONIBLE', 'Algunas prendas ya no están disponibles', { ids: reservation.unavailable });
    }

    const customer = upsertCustomer({ ...body, telefono: normalizePhone(body.telefono) });
    const items = reservation.products.map(orderItemFrom);
    const total = items.reduce((sum, item) => sum + item.precio_unitario, 0);
    const code = nextOrderCode();
    const message = buildWhatsappMessage(body.nombre.trim().split(/\s+/)[0], code, items, total);
    const order = {
      _id: orderId,
      codigo_orden: code,
      cliente_id: customer._id,
      items,
      total,
      estado_flujo: 'pendiente',
      historial_estados: [{ estado: 'pendiente', fecha: new Date().toISOString(), actor: 'web' }],
      reserva_expira: until,
      fecha_pago: null,
      origen: 'web',
      origen_utm: body.utm ?? null,
      ga_client_id: body.ga_client_id ?? null,
      idempotency_key: idempotencyKey,
      mensaje_whatsapp: message,
      createdAt: new Date().toISOString(),
    };
    db.orders.push(order);

    const response = {
      pedido: { codigo_orden: code, items, total, estado_flujo: 'pendiente', reserva_expira: until },
      whatsapp_url: `${whatsappChatUrl()}?text=${encodeURIComponent(message)}`,
    };
    db.idempotency.set(idempotencyKey, response);
    return HttpResponse.json(response, { status: 201 });
  }),
];
