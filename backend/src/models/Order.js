import mongoose from 'mongoose';
import { ORDER_STATUS } from '../constants/index.js';

const orderItemSchema = new mongoose.Schema({
  product_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  titulo: {
    type: String,
    required: true
  },
  sku: {
    type: String,
    required: true
  },
  talla: {
    type: String,
    default: ''
  },
  precio_unitario: {
    type: Number,
    required: true
  },
  costo_unitario: {
    type: Number,
    default: 0
  }
}, { _id: false });

const stateHistorySchema = new mongoose.Schema({
  estado: {
    type: String,
    enum: Object.values(ORDER_STATUS),
    required: true
  },
  fecha: {
    type: Date,
    default: Date.now
  },
  actor: {
    type: String,
    default: 'sistema'
  }
}, { _id: false });

const orderSchema = new mongoose.Schema({
  codigo_orden: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    index: true
  },
  cliente_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer',
    required: true,
    index: true
  },
  items: {
    type: [orderItemSchema],
    required: true,
    validate: [val => val.length > 0, 'La orden debe contener al menos una prenda']
  },
  total: {
    type: Number,
    required: true,
    min: 0
  },
  estado_flujo: {
    type: String,
    enum: Object.values(ORDER_STATUS),
    default: ORDER_STATUS.PENDIENTE,
    index: true
  },
  historial_estados: {
    type: [stateHistorySchema],
    default: []
  },
  reserva_expira: {
    type: Date,
    default: null
  },
  fecha_pago: {
    type: Date,
    default: null
  },
  origen: {
    type: String,
    enum: ['web', 'importado'],
    default: 'web'
  },
  origen_utm: {
    source: { type: String, default: null },
    medium: { type: String, default: null },
    campaign: { type: String, default: null }
  },
  ga_client_id: {
    type: String,
    default: null
  },
  idempotency_key: {
    type: String,
    unique: true,
    sparse: true,
    index: true
  },
  mensaje_whatsapp: {
    type: String,
    default: ''
  }
}, {
  timestamps: true,
  collection: 'orders'
});

orderSchema.index({ estado_flujo: 1, createdAt: -1 });
orderSchema.index({ fecha_pago: 1 }, { partialFilterExpression: { fecha_pago: { $exists: true } } });

export const Order = mongoose.model('Order', orderSchema);
