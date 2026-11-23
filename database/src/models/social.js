import { model, Schema } from 'mongoose';
import { SOCIAL_PLATFORMS, SOCIAL_POST_ORIGINS } from '../lib/constants.js';
import { nullable, ObjectId, requiredString, schemaOptions } from './shared.js';

const platform = { type: String, enum: SOCIAL_PLATFORMS, required: true };

const socialPostSchema = new Schema(
  {
    plataforma: platform,
    url: requiredString,
    id_externo: nullable(String),
    imagen: nullable(String),
    titulo: nullable(String),
    texto: nullable(String),
    fecha: nullable(Date),
    origen: { type: String, enum: SOCIAL_POST_ORIGINS, required: true },
    product_ids: { type: [{ type: ObjectId, ref: 'Product' }], default: [] },
  },
  schemaOptions('social_posts'),
);

const socialLinkSchema = new Schema(
  {
    plataforma: platform,
    usuario: requiredString,
    url: requiredString,
    lema: nullable(String),
    visible: { type: Boolean, default: true },
    orden: { type: Number, default: 0 },
  },
  schemaOptions('social_links'),
);

export const SocialPost = model('SocialPost', socialPostSchema);
export const SocialLink = model('SocialLink', socialLinkSchema);
