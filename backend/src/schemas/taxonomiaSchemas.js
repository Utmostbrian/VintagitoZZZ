import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const estiloSchema = z.object({
  nombre: z
    .string({ required_error: 'El nombre del estilo es obligatorio' })
    .min(1)
    .max(100)
    .trim(),
  descripcion: z
    .string()
    .max(500)
    .trim()
    .optional(),
  activo: z.boolean().optional(),
});

export const coleccionSchema = z.object({
  nombre: z
    .string({ required_error: 'El nombre de la coleccion es obligatorio' })
    .min(1)
    .max(100)
    .trim(),
  descripcion: z
    .string()
    .max(500)
    .trim()
    .optional(),
  estilo: z
    .string({ required_error: 'El estilo es obligatorio' })
    .regex(objectIdRegex, 'ID de estilo invalido'),
  activo: z.boolean().optional(),
});

export const tipoSchema = z.object({
  nombre: z
    .string({ required_error: 'El nombre del tipo es obligatorio' })
    .min(1)
    .max(100)
    .trim(),
  descripcion: z
    .string()
    .max(500)
    .trim()
    .optional(),
  activo: z.boolean().optional(),
});
