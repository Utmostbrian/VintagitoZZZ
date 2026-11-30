import {
  ADMIN_PAGE_SIZE,
  MAX_CUSTOMER_NAME_LENGTH,
  MAX_ITEMS_PER_ORDER,
  MAX_TRACKING_FIELD_LENGTH,
  normalizePhone,
  ORDER_STATES,
  ORDER_TRANSITIONS,
  PHONE_DIGITS_PATTERN,
  PHONE_FORMAT_MESSAGE,
} from '@vintagitozzz/database';
import { z } from 'zod';
import { objectIdList, requiredText, utmSchema } from './common.js';

// Estados a los que se puede llegar por alguna transición: todos menos el inicial.
const ORDER_TARGET_STATES = ORDER_STATES.filter((state) =>
  Object.values(ORDER_TRANSITIONS).some((targets) => targets.includes(state)));
const CONSENT_REQUIRED = 'Debe aceptar el consentimiento de datos';

export const crearPedidoSchema = z.object({
  ids: objectIdList({
    invalidMessage: 'ID de producto invalido',
    emptyMessage: 'Se requiere al menos un producto',
    max: MAX_ITEMS_PER_ORDER,
  }),
  nombre: requiredText({ message: 'El nombre es obligatorio', max: MAX_CUSTOMER_NAME_LENGTH }),
  telefono: z.string({ error: 'El telefono es obligatorio' })
    .transform(normalizePhone)
    .pipe(z.string().regex(PHONE_DIGITS_PATTERN, PHONE_FORMAT_MESSAGE)),
  consentimiento: z.object({ aceptado: z.literal(true, { error: CONSENT_REQUIRED }) }, { error: CONSENT_REQUIRED }),
  utm: utmSchema.optional(),
  ga_client_id: z.string().trim().max(MAX_TRACKING_FIELD_LENGTH).optional(),
});

export const cambiarEstadoPedidoSchema = z.object({
  estado: z.enum(ORDER_TARGET_STATES).optional(),
  minutos_extension: z.coerce.number().int().positive('Los minutos deben ser un entero positivo').optional(),
}).refine((data) => data.estado || data.minutos_extension, {
  message: 'Debe indicar un nuevo estado o minutos de extensión',
});

export const listarPedidosQuerySchema = z.object({
  estado: z.enum(ORDER_STATES).optional(),
  desde: z.string().optional(),
  hasta: z.string().optional(),
  pagina: z.coerce.number().int().positive().optional().default(1),
  limite: z.coerce.number().int().positive().max(ADMIN_PAGE_SIZE.max).optional().default(ADMIN_PAGE_SIZE.default),
});
