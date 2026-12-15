import { model, Schema } from 'mongoose';
import { nullable, ObjectId, schemaOptions, taxonomyFields } from './shared.js';

const styleSchema = new Schema(
  {
    ...taxonomyFields,
    descripcion: nullable(String),
    imagen: nullable(String),
    activo: { type: Boolean, default: true },
  },
  schemaOptions('styles'),
);

const collectionSchema = new Schema(
  {
    ...taxonomyFields,
    estilo_id: { type: ObjectId, ref: 'Style', required: true },
    descripcion: nullable(String),
    portada: nullable(String),
    // SKU de las prendas que muestra su página (cambio 55). Una prenda puede figurar en varias colecciones sin cambiar
    // su coleccion_id; una colección sin lista muestra todas las asignadas a ella.
    prendas: { type: [String], default: [] },
    fecha_lanzamiento: nullable(Date),
    activa: { type: Boolean, default: true },
  },
  schemaOptions('collections'),
);

const garmentTypeSchema = new Schema(taxonomyFields, schemaOptions('garment_types'));

export const Style = model('Style', styleSchema);
// PRD v1.4 §3.2: la entidad se llama Coleccion para no confundirla con una colección de MongoDB.
export const Coleccion = model('Coleccion', collectionSchema);
export const GarmentType = model('GarmentType', garmentTypeSchema);
