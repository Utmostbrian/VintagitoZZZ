import { model, Schema } from 'mongoose';
import { ORDER_ORIGINS, ORDER_STATES } from '../lib/constants.js';
import { nullable, ObjectId, requiredString, schemaOptions, utmSchema } from './shared.js';

// Copia de precio y costo al reservar: un cambio de precio posterior no altera el pedido (TRD §3).
const orderItemSchema = new Schema(
  {
    product_id: nullable(ObjectId, { ref: 'Product' }),
    titulo: requiredString,
    sku: nullable(String),
    talla: nullable(String),
    precio_unitario: { type: Number, required: true, min: 0 },
    costo_unitario: nullable(Number, { min: 0 }),
  },
  { _id: false },
);

const stateChangeSchema = new Schema(
  {
    estado: { type: String, enum: ORDER_STATES, required: true },
    fecha: { type: Date, required: true },
    actor: { type: String, required: true },
  },
  { _id: false },
);

// En las ventas importadas por CSV (RF-22) cliente_id y product_id quedan en null y idempotency_key no
// existe: el índice único parcial solo cubre los pedidos web.
const orderSchema = new Schema(
  {
    codigo_orden: requiredString,
    cliente_id: nullable(ObjectId, { ref: 'Customer' }),
    items: { type: [orderItemSchema], default: [] },
    total: { type: Number, required: true, min: 0 },
    estado_flujo: { type: String, enum: ORDER_STATES, default: 'pendiente' },
    historial_estados: { type: [stateChangeSchema], default: [] },
    reserva_expira: nullable(Date),
    fecha_pago: nullable(Date),
    origen: { type: String, enum: ORDER_ORIGINS, default: 'web' },
    origen_utm: nullable(utmSchema),
    ga_client_id: nullable(String),
    idempotency_key: String,
    mensaje_whatsapp: nullable(String),
  },
  schemaOptions('orders'),
);

export const Order = model('Order', orderSchema);
