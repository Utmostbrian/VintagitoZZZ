import mongoose from 'mongoose';
import { STOCK_STATUS, PUB_STATUS } from '../constants/index.js';

const productSchema = new mongoose.Schema({
  sku: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    uppercase: true,
    index: true
  },
  titulo: {
    type: String,
    required: true,
    trim: true
  },
  descripcion: {
    type: String,
    default: ''
  },
  coleccion_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Collection',
    required: true,
    index: true
  },
  estilo_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Style',
    required: true,
    index: true
  },
  tipo_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'GarmentType',
    required: true,
    index: true
  },
  talla_etiqueta: {
    type: String,
    trim: true,
    default: ''
  },
  medidas_cm: {
    pecho: { type: Number, default: null },
    largo: { type: Number, default: null },
    cintura: { type: Number, default: null }
  },
  condicion: {
    type: Number,
    min: 1,
    max: 10,
    default: 8
  },
  detalles_uso: {
    type: String,
    default: ''
  },
  precio: {
    type: Number,
    required: true,
    min: 0
  },
  costo: {
    type: Number,
    default: 0,
    min: 0
  },
  estado_stock: {
    type: String,
    enum: Object.values(STOCK_STATUS),
    default: STOCK_STATUS.DISPONIBLE,
    index: true
  },
  estado_publicacion: {
    type: String,
    enum: Object.values(PUB_STATUS),
    default: PUB_STATUS.BORRADOR,
    index: true
  },
  publicar_en: {
    type: Date,
    default: null
  },
  fecha_publicacion: {
    type: Date,
    default: null
  },
  fecha_venta: {
    type: Date,
    default: null
  },
  destacado: {
    desde: { type: Date, default: null },
    hasta: { type: Date, default: null },
    orden: { type: Number, default: 0 }
  },
  reservado_hasta: {
    type: Date,
    default: null
  },
  reservado_orden: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    default: null
  },
  imagenes: {
    type: [String], // Array de public_id en Cloudinary
    default: []
  }
}, {
  timestamps: true,
  collection: 'products'
});

// Índices compuestos recomendados en TRD Sección 3
productSchema.index(
  { estado_publicacion: 1, estado_stock: 1, estilo_id: 1, fecha_publicacion: -1, precio: 1 },
  { name: 'idx_catalogo_estilo' }
);
productSchema.index(
  { estado_publicacion: 1, estado_stock: 1, coleccion_id: 1, fecha_publicacion: -1 },
  { name: 'idx_catalogo_coleccion' }
);
productSchema.index(
  { estado_publicacion: 1, estado_stock: 1, tipo_id: 1, talla_etiqueta: 1, fecha_publicacion: -1 },
  { name: 'idx_catalogo_tipo_talla' }
);
productSchema.index(
  { titulo: 'text', descripcion: 'text' },
  { name: 'idx_texto_busqueda', default_language: 'spanish' }
);
productSchema.index(
  { reservado_hasta: 1 },
  { partialFilterExpression: { estado_stock: 'reservada' }, name: 'idx_reservas_vencidas' }
);
productSchema.index(
  { publicar_en: 1 },
  { partialFilterExpression: { estado_publicacion: 'programada' }, name: 'idx_publicacion_programada' }
);

export const Product = mongoose.model('Product', productSchema);
