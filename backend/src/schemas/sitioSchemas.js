import {
  COUNTRY_CODE_PATTERN,
  MAX_ALT_TEXT_LENGTH,
  RETURN_FEES,
  RETURN_METHODS,
  RETURN_POLICY_CATEGORIES,
} from '@vintagitozzz/database';
import { z } from 'zod';
import { requiredText } from './common.js';

export const cambiarImagenSchema = z.object({
  texto_alternativo: requiredText({ message: 'El texto alternativo es obligatorio', max: MAX_ALT_TEXT_LENGTH }),
});

const countryCode = z.string().regex(COUNTRY_CODE_PATTERN, 'Usa el código de país ISO 3166-1 alfa-2, por ejemplo BO');
const dayCount = z.number().int().min(0);
const dayRange = z.object({ min: dayCount, max: dayCount })
  .refine(({ min, max }) => min <= max, { message: 'El mínimo de días no puede superar al máximo', path: ['max'] });
const catalogKey = (catalog) => z.enum(Object.keys(catalog));

const shippingSchema = z.object({
  pais: countryCode,
  costo: z.number().min(0, 'El costo de envío no puede ser negativo'),
  dias_preparacion: dayRange,
  dias_transito: dayRange,
});

const returnPolicySchema = z.object({
  pais: countryCode,
  categoria: catalogKey(RETURN_POLICY_CATEGORIES),
  dias: z.number().int().min(1).nullable().default(null),
  metodo: catalogKey(RETURN_METHODS).nullable().default(null),
  cargo: catalogKey(RETURN_FEES).nullable().default(null),
}).refine(({ categoria, dias }) => categoria !== 'plazo_limitado' || dias !== null, {
  message: 'Indica cuántos días hay para devolver',
  path: ['dias'],
});

// Marcas, colecciones de portada y destacados conservan su validación en SitioService.
export const editarSitioSchema = z.looseObject({
  politicas_comerciales: z.strictObject({
    envio: shippingSchema.nullable().optional(),
    devoluciones: returnPolicySchema.nullable().optional(),
  }).optional(),
});
