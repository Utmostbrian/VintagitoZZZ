import { model, Schema } from 'mongoose';
import { CUSTOMER_SEGMENTS, PHONE_DIGITS_PATTERN } from '../lib/constants.js';
import { nullable, requiredString, schemaOptions, utmSchema } from './shared.js';

const consentSchema = new Schema(
  {
    aceptado: { type: Boolean, required: true },
    fecha: { type: Date, required: true },
    version_aviso: { type: String, required: true },
  },
  { _id: false },
);

// Sin correo ni dirección: la entrega se coordina por WhatsApp (TRD §3, RNF-07).
const customerSchema = new Schema(
  {
    nombre: requiredString,
    telefono: { ...requiredString, match: PHONE_DIGITS_PATTERN },
    consentimiento: { type: consentSchema, required: true },
    origen_utm: nullable(utmSchema),
    notas: nullable(String),
    segmento: { type: String, enum: CUSTOMER_SEGMENTS, default: 'nuevo' },
  },
  schemaOptions('customers'),
);

export const Customer = model('Customer', customerSchema);
