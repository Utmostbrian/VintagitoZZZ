import { EVENT_TYPES, MAX_TRACKING_FIELD_LENGTH } from '@vintagitozzz/database';
import { z } from 'zod';
import { objectId, utmSchema } from './common.js';

export const eventoSchema = z.object({
  tipo: z.enum(EVENT_TYPES, { error: `El tipo debe ser uno de: ${EVENT_TYPES.join(', ')}` }),
  product_id: objectId('ID de producto invalido').optional(),
  sesion: z.string().trim().max(MAX_TRACKING_FIELD_LENGTH).optional(),
  filtros: z.record(z.string(), z.unknown()).optional(),
  utm: utmSchema.optional(),
});
