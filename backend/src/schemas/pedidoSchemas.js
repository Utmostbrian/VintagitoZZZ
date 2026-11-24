import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const crearPedidoSchema = z.object({
  ids: z
    .array(
      z.string().regex(objectIdRegex, 'ID de producto invalido')
    )
    .min(1, 'Se requiere al menos un producto')
    .max(20),
  nombre: z
    .string({ required_error: 'El nombre es obligatorio' })
    .min(1)
    .max(200)
    .trim(),
  telefono: z
    .string({ required_error: 'El telefono es obligatorio' })
    .min(7)
    .max(20)
    .trim(),
  consentimiento: z
    .literal(true, {
      errorMap: () => ({ message: 'Debe aceptar el consentimiento de datos' }),
    }),
  utm: z
    .object({
      source: z.string().max(100).optional(),
      medium: z.string().max(100).optional(),
      campaign: z.string().max(100).optional(),
    })
    .optional(),
  ga_client_id: z
    .string()
    .max(100)
    .trim()
    .optional(),
});
