import { z } from 'zod';
import { objectIdList, requiredText, utmSchema } from './common.js';

const MAX_ITEMS_PER_ORDER = 20;

export const crearPedidoSchema = z.object({
  ids: objectIdList({
    invalidMessage: 'ID de producto invalido',
    emptyMessage: 'Se requiere al menos un producto',
    max: MAX_ITEMS_PER_ORDER,
  }),
  nombre: requiredText({ message: 'El nombre es obligatorio', max: 200 }),
  telefono: z.string({ error: 'El telefono es obligatorio' }).trim().min(7).max(20),
  consentimiento: z.literal(true, { error: 'Debe aceptar el consentimiento de datos' }),
  utm: utmSchema.optional(),
  ga_client_id: z.string().trim().max(100).optional(),
});
