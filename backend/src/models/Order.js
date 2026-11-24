import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    product_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    titulo: { type: String, required: true },
    sku: { type: String, required: true },
    talla: { type: String, default: null },
    precio_unitario: { type: Number, required: true },
    costo_unitario: { type: Number, default: null },
  },
  { _id: false }
);

const historialEstadoSchema = new mongoose.Schema(
  {
    estado: { type: String, required: true },
    fecha: { type: Date, default: Date.now },
    actor: { type: String, default: null },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    codigo_orden: {
      type: String,
      unique: true,
      required: true,
      trim: true,
    },
    cliente_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
    },
    items: {
      type: [orderItemSchema],
      default: [],
    },
    total: {
      type: Number,
      required: true,
    },
    estado_flujo: {
      type: String,
      enum: ['pendiente', 'confirmado', 'pagado', 'entregado', 'cancelado'],
      default: 'pendiente',
    },
    historial_estados: {
      type: [historialEstadoSchema],
      default: [],
    },
    reserva_expira: {
      type: Date,
      default: null,
    },
    fecha_pago: {
      type: Date,
      default: null,
    },
    origen: {
      type: String,
      enum: ['web', 'importado'],
      default: 'web',
    },
    origen_utm: {
      source: { type: String, default: null },
      medium: { type: String, default: null },
      campaign: { type: String, default: null },
    },
    ga_client_id: {
      type: String,
      default: null,
    },
    idempotency_key: {
      type: String,
      unique: true,
      required: true,
    },
    mensaje_whatsapp: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: 'orders',
  }
);

orderSchema.index({ codigo_orden: 1 }, { unique: true });
orderSchema.index({ estado_flujo: 1, createdAt: -1 });
orderSchema.index(
  { fecha_pago: 1 },
  { partialFilterExpression: { fecha_pago: { $exists: true } } }
);
orderSchema.index({ idempotency_key: 1 }, { unique: true });

const Order = mongoose.model('Order', orderSchema);

export default Order;
