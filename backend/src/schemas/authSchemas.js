import { z } from 'zod';

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'El email es obligatorio' })
    .email('Formato de email invalido')
    .max(255)
    .trim()
    .toLowerCase(),
  password: z.string().min(1, 'La contraseña no puede estar vacia').max(128).optional(),
  clave: z.string().min(1, 'La clave no puede estar vacia').max(128).optional(),
}).refine((data) => data.password || data.clave, {
  message: 'La contraseña o clave es obligatoria',
  path: ['password'],
});

export const refreshSchema = z.object({}).optional();
