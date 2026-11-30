import { model, Schema } from 'mongoose';
import { COUNTRY_CODE_PATTERN } from '../lib/constants.js';
import { RETURN_FEES, RETURN_METHODS, RETURN_POLICY_CATEGORIES } from '../lib/seo.js';
import { nullable, ObjectId, requiredString, schemaOptions } from './shared.js';

const { Mixed } = Schema.Types;

const subdocument = (fields) => new Schema(fields, { _id: false });
const countryCode = { type: String, required: true, match: COUNTRY_CODE_PATTERN };
const days = { type: Number, required: true, min: 0 };
const dayRange = subdocument({ min: days, max: days });

// Envío y devoluciones del bloque politicas_comerciales (schema.org merchant listing y feed de Merchant Center).
const shippingSchema = subdocument({
  pais: countryCode,
  costo: { type: Number, required: true, min: 0 },
  dias_preparacion: { type: dayRange, required: true },
  dias_transito: { type: dayRange, required: true },
});

const returnPolicySchema = subdocument({
  pais: countryCode,
  categoria: { type: String, required: true, enum: Object.keys(RETURN_POLICY_CATEGORIES) },
  dias: nullable(Number, {
    min: 1,
    required() {
      return this.categoria === 'plazo_limitado';
    },
  }),
  metodo: nullable(String, { enum: [...Object.keys(RETURN_METHODS), null] }),
  cargo: nullable(String, { enum: [...Object.keys(RETURN_FEES), null] }),
});

// Un documento por bloque de la landing. Los bloques de lista (marcas, categorias_portada,
// colecciones_portada) guardan sus elementos en items (docs/BASE_DE_DATOS.md).
const siteContentSchema = new Schema(
  {
    bloque: requiredString,
    cloudinary_public_id: nullable(String),
    texto_alternativo: nullable(String, {
      // RF-26: toda imagen de la landing exige texto alternativo.
      required() {
        return Boolean(this.cloudinary_public_id);
      },
    }),
    titulo: nullable(String),
    subtitulo: nullable(String),
    texto: nullable(String),
    secciones: nullable([Mixed]),
    llamado: nullable(Mixed),
    items: nullable([Mixed]),
    // Sin valor por defecto: solo el bloque politicas_comerciales los lleva.
    envio: shippingSchema,
    devoluciones: returnPolicySchema,
    actualizado_por: nullable(ObjectId, { ref: 'User' }),
  },
  schemaOptions('site_content'),
);

export const SiteContent = model('SiteContent', siteContentSchema);
