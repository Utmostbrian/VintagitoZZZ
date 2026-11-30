import { model, Schema } from 'mongoose';
import { DOCUMENT_TYPES, MAX_DOCUMENT_CATEGORY_LENGTH } from '../lib/constants.js';
import { nullable, ObjectId, requiredString, schemaOptions } from './shared.js';

// El archivo vive en Cloudinary con type "authenticated"; aquí solo su public_id (TRD 4.7).
const businessDocumentSchema = new Schema(
  {
    tipo: { type: String, enum: DOCUMENT_TYPES, required: true },
    cloudinary_public_id: requiredString,
    resource_type: { type: String, default: 'image' },
    nombre_original: requiredString,
    tamano: { type: Number, required: true, min: 0 },
    fecha_documento: { type: Date, required: true },
    pedido_id: nullable(ObjectId, { ref: 'Order' }),
    product_id: nullable(ObjectId, { ref: 'Product' }),
    notas: nullable(String),
    // Gasto del negocio para el reporte de Finanzas (CAMBIOS_PRD_TRD, cambio 14). Sin monto no hay categoría.
    monto: nullable(Number, { validate: { validator: (value) => value === null || value > 0, message: 'monto debe ser mayor que 0' } }),
    categoria: nullable(String, { trim: true, maxlength: MAX_DOCUMENT_CATEGORY_LENGTH }),
    subido_por: { type: ObjectId, ref: 'User', required: true },
  },
  schemaOptions('documents'),
);

export const BusinessDocument = model('BusinessDocument', businessDocumentSchema);
