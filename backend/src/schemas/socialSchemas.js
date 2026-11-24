import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const publicacionSchema = z.object({
  titulo: z
    .string({ required_error: 'El titulo es obligatorio' })
    .min(1)
    .max(200)
    .trim(),
  contenido: z
    .string()
    .max(5000)
    .trim()
    .optional(),
  imagen_url: z
    .string()
    .url('URL de imagen invalida')
    .optional(),
  enlace: z
    .string()
    .url('URL de enlace invalida')
    .optional(),
  activo: z.boolean().optional(),
});

export const perfilSchema = z.object({
  plataforma: z
    .string({ required_error: 'La plataforma es obligatoria' })
    .min(1)
    .max(50)
    .trim(),
  url: z
    .string({ required_error: 'La URL es obligatoria' })
    .url('Formato de URL invalido'),
  icono: z
    .string()
    .max(50)
    .trim()
    .optional(),
  activo: z.boolean().optional(),
});

export const vincularSchema = z.object({
  prendas: z
    .array(
      z.string().regex(objectIdRegex, 'ID de prenda invalido')
    )
    .min(1, 'Se requiere al menos una prenda')
    .max(20),
});
