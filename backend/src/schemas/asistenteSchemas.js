import { z } from 'zod';

export const asistenteSchema = z.object({
  mensaje: z
    .string({ required_error: 'El mensaje es obligatorio' })
    .min(1, 'El mensaje no puede estar vacio')
    .max(500, 'El mensaje no puede exceder 500 caracteres')
    .trim(),
});
