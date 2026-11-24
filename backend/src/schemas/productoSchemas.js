import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const crearProductoSchema = z.object({
  nombre: z
    .string({ required_error: 'El nombre es obligatorio' })
    .min(1)
    .max(200)
    .trim(),
  descripcion: z
    .string()
    .max(2000)
    .trim()
    .optional(),
  precio: z
    .number({ required_error: 'El precio es obligatorio' })
    .positive('El precio debe ser positivo')
    .finite(),
  talla: z
    .string({ required_error: 'La talla es obligatoria' })
    .min(1)
    .max(20)
    .trim(),
  estilo: z
    .string({ required_error: 'El estilo es obligatorio' })
    .regex(objectIdRegex, 'ID de estilo invalido'),
  coleccion: z
    .string({ required_error: 'La coleccion es obligatoria' })
    .regex(objectIdRegex, 'ID de coleccion invalido'),
  tipo: z
    .string({ required_error: 'El tipo es obligatorio' })
    .regex(objectIdRegex, 'ID de tipo invalido'),
  imagenes: z
    .array(
      z.object({
        url: z.string().url('URL de imagen invalida'),
        texto_alternativo: z.string().max(300).trim().optional(),
      })
    )
    .min(1, 'Se requiere al menos una imagen')
    .max(10)
    .optional(),
  destacado: z.boolean().optional(),
  activo: z.boolean().optional(),
});

export const editarProductoSchema = crearProductoSchema.partial();

export const disponibilidadSchema = z.object({
  ids: z
    .array(
      z.string().regex(objectIdRegex, 'ID de producto invalido')
    )
    .min(1, 'Se requiere al menos un ID')
    .max(50),
});
