import { z } from 'zod';

export const documentoMetadataSchema = z.object({
  nombre: z
    .string({ required_error: 'El nombre del documento es obligatorio' })
    .min(1)
    .max(200)
    .trim(),
  categoria: z
    .string()
    .max(100)
    .trim()
    .optional(),
});
