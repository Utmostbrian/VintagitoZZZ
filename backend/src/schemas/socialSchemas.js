import { MAX_PRODUCT_IDS_PER_REQUEST, SOCIAL_PLATFORMS } from '@vintagitozzz/database';
import { z } from 'zod';
import { objectId } from './common.js';

const httpsUrl = (message) => z.url({ protocol: /^https$/, error: message });
const optionalText = z.string().trim().nullable().optional();
// Una lista vacía desvincula todas las prendas de la publicación.
const productIds = z.array(objectId('ID de prenda inválido')).max(MAX_PRODUCT_IDS_PER_REQUEST);

// El origen y el id externo los pone el servidor (manual) o el job de Instagram (api), nunca el panel.
export const crearPublicacionSchema = z.object({
  plataforma: z.enum(SOCIAL_PLATFORMS, { error: 'Plataforma no admitida' }),
  url: httpsUrl('Pega el enlace https de la publicación'),
  imagen: httpsUrl('La imagen debe ser un enlace https').nullable().optional(),
  titulo: optionalText,
  texto: optionalText,
  fecha: z.iso.datetime({ offset: true, error: 'Fecha inválida' }).nullable().optional(),
  product_ids: productIds.optional(),
});

export const editarPublicacionSchema = crearPublicacionSchema.partial();

export const vincularPrendasSchema = z.object({
  product_ids: productIds,
});
