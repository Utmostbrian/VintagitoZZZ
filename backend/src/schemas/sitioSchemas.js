import { z } from 'zod';

export const cambiarImagenSchema = z.object({
  texto_alternativo: z
    .string({ required_error: 'El texto alternativo es obligatorio' })
    .min(1, 'El texto alternativo no puede estar vacio')
    .max(300)
    .trim(),
});
