import { Schema } from 'mongoose';

export const { ObjectId } = Schema.Types;

/** Todas las colecciones llevan createdAt y updatedAt (TRD v1.4 §3). */
export const schemaOptions = (collection) => ({ collection, timestamps: true, versionKey: false });

export const nullable = (type, options = {}) => ({ type, default: null, ...options });

export const requiredString = { type: String, required: true, trim: true };

export const subdocument = (fields) => new Schema(fields, { _id: false });

export const utmSchema = subdocument({ source: String, medium: String, campaign: String });

/** Campos comunes de estilos, colecciones y tipos de prenda. El slug anterior redirige (RF-16). */
export const taxonomyFields = {
  nombre: requiredString,
  slug: { ...requiredString, lowercase: true },
  slugs_previos: { type: [String], default: [] },
  orden: { type: Number, default: 0 },
};
