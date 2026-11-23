import { model, Schema } from 'mongoose';
import { EVENT_TYPES } from '../lib/constants.js';
import { nullable, ObjectId, requiredString, schemaOptions, utmSchema } from './shared.js';

// sesion es un identificador anónimo: el registro propio no guarda datos personales (RNF-07).
const eventSchema = new Schema(
  {
    tipo: { type: String, enum: EVENT_TYPES, required: true },
    product_id: nullable(ObjectId, { ref: 'Product' }),
    sesion: requiredString,
    filtros: nullable(Schema.Types.Mixed),
    utm: nullable(utmSchema),
  },
  schemaOptions('events'),
);

export const Event = model('Event', eventSchema);
