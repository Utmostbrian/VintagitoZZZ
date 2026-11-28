import { z } from 'zod';

export const disponibilidadSchema = z.object({
  ids: z.array(z.string().trim().min(1, 'ID no puede estar vacío')).min(1, 'Se requiere al menos un ID').max(50),
});

export const crearProductoSchema = z.object({
  titulo: z.string({ error: 'El nombre es obligatorio' }).trim().min(1, 'El nombre es obligatorio').max(120),
  tipo_id: z.string({ error: 'Elige una categoría' }).trim().min(1, 'Elige una categoría'),
  coleccion_id: z.string({ error: 'Elige una colección' }).trim().min(1, 'Elige una colección'),
  precio: z.coerce.number({ error: 'El precio debe ser un número' }).positive('El precio debe ser mayor a cero'),
  costo: z.coerce.number().min(0, 'El costo no puede ser negativo').nullable().optional(),
  condicion: z.coerce.number().int().min(1, 'El estado va de 1 a 10').max(10, 'El estado va de 1 a 10').nullable().optional(),
  detalles_uso: z.string().trim().nullable().optional(),
  talla_etiqueta: z.string().trim().nullable().optional(),
  medidas_cm: z.record(z.string(), z.any()).nullable().optional(),
  descripcion: z.string().trim().nullable().optional(),
  estado_publicacion: z.enum(['borrador', 'programada', 'publicada'], {
    error: 'Estado de publicación inválido',
  }).default('borrador'),
  publicar_en: z.union([z.string().datetime(), z.date(), z.string().trim()]).nullable().optional(),
  destacado: z.object({
    desde: z.union([z.string(), z.date()]).optional(),
    hasta: z.union([z.string(), z.date()]).optional(),
    orden: z.number().int().optional(),
  }).nullable().optional(),
  imagenes: z.array(z.string().trim()).optional().default([]),
  sku: z.string().trim().optional(),
});

export const editarProductoSchema = crearProductoSchema.partial();

export const listarProductosQuerySchema = z.object({
  estilo: z.string().optional(),
  coleccion: z.string().optional(),
  tipo: z.string().optional(),
  talla: z.string().optional(),
  estado: z.string().optional(),
  precio_min: z.coerce.number().min(0).optional(),
  precio_max: z.coerce.number().min(0).optional(),
  q: z.string().optional(),
  orden: z.enum(['recientes', 'precio_asc', 'precio_desc']).optional(),
  cursor: z.string().optional(),
  limite: z.coerce.number().int().positive().max(60).optional(),
});
