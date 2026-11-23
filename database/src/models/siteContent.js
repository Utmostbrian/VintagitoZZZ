import { model, Schema } from 'mongoose';
import { nullable, ObjectId, requiredString, schemaOptions } from './shared.js';

const { Mixed } = Schema.Types;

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
    actualizado_por: nullable(ObjectId, { ref: 'User' }),
  },
  schemaOptions('site_content'),
);

export const SiteContent = model('SiteContent', siteContentSchema);
