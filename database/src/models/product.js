import { model, Schema } from 'mongoose';
import { PRODUCT_CONDITION_RANGE, PUBLICATION_STATES, STOCK_STATES } from '../lib/constants.js';
import { nullable, ObjectId, requiredString, schemaOptions } from './shared.js';

const measurementsSchema = new Schema({ pecho: Number, largo: Number, cintura: Number }, { _id: false });

const featuredSchema = new Schema(
  {
    desde: nullable(Date),
    hasta: nullable(Date),
    orden: { type: Number, required: true },
  },
  { _id: false },
);

// Talla, medidas, condición y costo aceptan null hasta que el cliente los cargue (CAMBIOS_PRD_TRD, cambio 5).
const productSchema = new Schema(
  {
    sku: { ...requiredString, uppercase: true },
    slug: { ...requiredString, lowercase: true },
    titulo: requiredString,
    descripcion: nullable(String),
    coleccion_id: { type: ObjectId, ref: 'Coleccion', required: true },
    estilo_id: { type: ObjectId, ref: 'Style', required: true },
    tipo_id: { type: ObjectId, ref: 'GarmentType', required: true },
    talla_etiqueta: nullable(String),
    medidas_cm: nullable(measurementsSchema),
    condicion: nullable(Number, PRODUCT_CONDITION_RANGE),
    detalles_uso: nullable(String),
    precio: { type: Number, required: true, min: 0 },
    // Solo para el administrador (TRD §5): el servicio lo pide con select('+costo').
    costo: nullable(Number, { min: 0, select: false }),
    estado_stock: { type: String, enum: STOCK_STATES, default: 'disponible' },
    estado_publicacion: { type: String, enum: PUBLICATION_STATES, default: 'borrador' },
    publicar_en: nullable(Date),
    fecha_publicacion: nullable(Date),
    fecha_venta: nullable(Date),
    destacado: nullable(featuredSchema),
    reservado_hasta: nullable(Date),
    reservado_orden: nullable(ObjectId, { ref: 'Order' }),
    imagenes: { type: [String], default: [] },
  },
  schemaOptions('products'),
);

export const Product = model('Product', productSchema);
