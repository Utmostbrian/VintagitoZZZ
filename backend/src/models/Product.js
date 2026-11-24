import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    sku: {
      type: String,
      unique: true,
      required: true,
      trim: true,
    },
    titulo: {
      type: String,
      required: true,
      trim: true,
    },
    descripcion: {
      type: String,
      default: '',
    },
    coleccion_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Collection',
      required: true,
    },
    // Copia del estilo de la coleccion para filtrado con indice simple (D-04)
    estilo_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Style',
      required: true,
    },
    tipo_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'GarmentType',
      required: true,
    },
    talla_etiqueta: {
      type: String,
      default: null,
    },
    medidas_cm: {
      pecho: { type: Number, default: null },
      largo: { type: Number, default: null },
      cintura: { type: Number, default: null },
    },
    condicion: {
      type: Number,
      min: 1,
      max: 10,
      default: null,
    },
    detalles_uso: {
      type: String,
      default: '',
    },
    precio: {
      type: Number,
      required: true,
      min: 0,
    },
    costo: {
      type: Number,
      min: 0,
      default: null,
    },
    estado_stock: {
      type: String,
      enum: ['disponible', 'reservada', 'vendida'],
      default: 'disponible',
    },
    estado_publicacion: {
      type: String,
      enum: ['borrador', 'programada', 'publicada'],
      default: 'borrador',
    },
    publicar_en: {
      type: Date,
      default: null,
    },
    fecha_publicacion: {
      type: Date,
      default: null,
    },
    fecha_venta: {
      type: Date,
      default: null,
    },
    destacado: {
      desde: { type: Date, default: null },
      hasta: { type: Date, default: null },
      orden: { type: Number, default: 0 },
    },
    reservado_hasta: {
      type: Date,
      default: null,
    },
    reservado_orden: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    imagenes: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
    collection: 'products',
  }
);

// Indices segun TRD Tabla 14
productSchema.index({ sku: 1 }, { unique: true });

// Catalogo publico por estilo
productSchema.index({
  estado_publicacion: 1,
  estado_stock: 1,
  estilo_id: 1,
  fecha_publicacion: -1,
  precio: 1,
});

// Catalogo publico por coleccion
productSchema.index({
  estado_publicacion: 1,
  estado_stock: 1,
  coleccion_id: 1,
  fecha_publicacion: -1,
});

// Catalogo publico por tipo y talla
productSchema.index({
  estado_publicacion: 1,
  estado_stock: 1,
  tipo_id: 1,
  talla_etiqueta: 1,
  fecha_publicacion: -1,
});

// Busqueda de texto en titulo y descripcion
productSchema.index(
  { titulo: 'text', descripcion: 'text' },
  { default_language: 'spanish' }
);

// Expiracion de reservas
productSchema.index(
  { reservado_hasta: 1 },
  { partialFilterExpression: { estado_stock: 'reservada' } }
);

// Publicacion programada
productSchema.index(
  { publicar_en: 1 },
  { partialFilterExpression: { estado_publicacion: 'programada' } }
);

// Proteccion contra inyeccion de operadores en filtros
productSchema.set('sanitizeFilter', true);

const Product = mongoose.model('Product', productSchema);

export default Product;
