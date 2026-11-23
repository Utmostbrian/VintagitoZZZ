import { model, Schema } from 'mongoose';
import { DOCUMENT_TYPES } from '../lib/constants.js';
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
    subido_por: { type: ObjectId, ref: 'User', required: true },
  },
  schemaOptions('documents'),
);

export const BusinessDocument = model('BusinessDocument', businessDocumentSchema);
