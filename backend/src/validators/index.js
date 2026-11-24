import { z } from 'zod';
import mongoose from 'mongoose';
import {
  ROLES,
  STOCK_STATUS,
  PUB_STATUS,
  ORDER_STATUS,
  DOCUMENT_TYPES,
  EVENT_TYPES,
  SITE_BLOCKS
} from '../constants/index.js';

// Validador personalizado para ObjectId de MongoDB
export const objectIdSchema = z.string().refine((val) => mongoose.Types.ObjectId.isValid(val), {
  message: 'ID de MongoDB inválido'
});

// --- AUTENTICACIÓN ---
export const loginSchema = z.object({
  email: z.string().email('Correo electrónico inválido').trim().toLowerCase(),
  password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres')
});

export const olvidePasswordSchema = z.object({
  email: z.string().email('Correo electrónico inválido').trim().toLowerCase()
});

export const verificarCodigoSchema = z.object({
  email: z.string().email('Correo electrónico inválido').trim().toLowerCase(),
  codigo: z.string().length(6, 'El código debe tener exactamente 6 dígitos').regex(/^\d{6}$/, 'El código debe ser numérico')
});

export const restablecerPasswordSchema = z.object({
  email: z.string().email('Correo electrónico inválido').trim().toLowerCase(),
  codigo: z.string().length(6, 'El código debe tener exactamente 6 dígitos').regex(/^\d{6}$/, 'El código debe ser numérico'),
  nuevo_password: z.string().min(6, 'La nueva contraseña debe tener al menos 6 caracteres')
});

// --- TAXONOMÍAS ---
export const createStyleSchema = z.object({
  nombre: z.string().min(2, 'El nombre debe tener al menos 2 caracteres').trim(),
  slug: z.string().min(2).trim().toLowerCase().optional(),
  descripcion: z.string().optional().default(''),
  imagen: z.string().optional().default(''),
  orden: z.coerce.number().optional().default(0),
  activo: z.boolean().optional().default(true)
});

export const updateStyleSchema = createStyleSchema.partial();

export const createCollectionSchema = z.object({
  nombre: z.string().min(2, 'El nombre debe tener al menos 2 caracteres').trim(),
  slug: z.string().min(2).trim().toLowerCase().optional(),
  estilo_id: objectIdSchema,
  descripcion: z.string().optional().default(''),
  portada: z.string().optional().default(''),
  fecha_lanzamiento: z.coerce.date().optional(),
  orden: z.coerce.number().optional().default(0),
  activa: z.boolean().optional().default(true)
});

export const updateCollectionSchema = createCollectionSchema.partial();

export const createGarmentTypeSchema = z.object({
  nombre: z.string().min(2, 'El nombre debe tener al menos 2 caracteres').trim(),
  slug: z.string().min(2).trim().toLowerCase().optional(),
  orden: z.coerce.number().optional().default(0),
  activo: z.boolean().optional().default(true)
});

export const updateGarmentTypeSchema = createGarmentTypeSchema.partial();

// --- PRODUCTOS ---
export const createProductSchema = z.object({
  sku: z.string().min(2, 'El SKU es requerido').trim().toUpperCase(),
  titulo: z.string().min(3, 'El título debe tener al menos 3 caracteres').trim(),
  descripcion: z.string().optional().default(''),
  coleccion_id: objectIdSchema,
  tipo_id: objectIdSchema,
  talla_etiqueta: z.string().trim().optional().default(''),
  medidas_cm: z.object({
    pecho: z.coerce.number().nullable().optional(),
    largo: z.coerce.number().nullable().optional(),
    cintura: z.coerce.number().nullable().optional()
  }).optional().default({}),
  condicion: z.coerce.number().min(1).max(10).default(8),
  detalles_uso: z.string().optional().default(''),
  precio: z.coerce.number().positive('El precio debe ser un número positivo'),
  costo: z.coerce.number().min(0, 'El costo no puede ser negativo').optional().default(0),
  estado_stock: z.enum(Object.values(STOCK_STATUS)).optional().default(STOCK_STATUS.DISPONIBLE),
  estado_publicacion: z.enum(Object.values(PUB_STATUS)).optional().default(PUB_STATUS.BORRADOR),
  publicar_en: z.coerce.date().nullable().optional(),
  destacado: z.object({
    desde: z.coerce.date().nullable().optional(),
    hasta: z.coerce.date().nullable().optional(),
    orden: z.coerce.number().optional().default(0)
  }).nullable().optional(),
  imagenes: z.array(z.string()).optional().default([])
});

export const updateProductSchema = createProductSchema.partial();

export const queryCatalogSchema = z.object({
  estilo: z.string().optional(),
  coleccion: z.string().optional(),
  tipo: z.string().optional(),
  talla: z.string().optional(),
  estado: z.string().optional(),
  precio_min: z.coerce.number().optional(),
  precio_max: z.coerce.number().optional(),
  q: z.string().optional(),
  orden: z.enum(['recientes', 'precio_asc', 'precio_desc', 'condicion_desc']).optional().default('recientes'),
  cursor: z.string().optional(),
  limite: z.coerce.number().min(1).max(100).optional().default(24)
});

export const checkAvailabilitySchema = z.object({
  ids: z.array(objectIdSchema).min(1, 'Debe enviar al menos un ID de prenda')
});

// --- PEDIDOS ---
export const createOrderSchema = z.object({
  ids: z.array(objectIdSchema).min(1, 'El pedido debe tener al menos una prenda'),
  nombre: z.string().min(2, 'El nombre es obligatorio'),
  telefono: z.string().regex(/^\+?[0-9]{7,15}$/, 'Formato de teléfono internacional inválido (solo dígitos y prefijo)'),
  consentimiento: z.object({
    aceptado: z.literal(true, {
      errorMap: () => ({ message: 'Debe aceptar el aviso de privacidad para continuar (RNF-07)' })
    }),
    version_aviso: z.string().optional().default('v1.0')
  }),
  utm: z.object({
    source: z.string().optional(),
    medium: z.string().optional(),
    campaign: z.string().optional()
  }).optional(),
  ga_client_id: z.string().optional()
});

export const updateOrderStatusSchema = z.object({
  estado: z.enum(Object.values(ORDER_STATUS)).optional(),
  minutos_extension: z.coerce.number().positive().optional()
}).refine(data => data.estado !== undefined || data.minutos_extension !== undefined, {
  message: 'Debe especificar un nuevo estado o minutos de extensión'
});

// --- DOCUMENTOS ---
export const documentMetadataSchema = z.object({
  tipo: z.enum(Object.values(DOCUMENT_TYPES)),
  fecha_documento: z.coerce.date().optional(),
  pedido_id: objectIdSchema.optional().nullable(),
  product_id: objectIdSchema.optional().nullable(),
  notas: z.string().optional().default('')
});

// --- SITIO Y REDES ---
export const updateSiteImageSchema = z.object({
  texto_alternativo: z.string().min(3, 'El texto alternativo es obligatorio para accesibilidad (RNF-04)')
});

export const socialLinkSchema = z.object({
  plataforma: z.string().min(2).trim(),
  url: z.string().url('URL inválida').trim(),
  visible: z.boolean().optional().default(true),
  orden: z.coerce.number().optional().default(0)
});

export const socialPostManualSchema = z.object({
  plataforma: z.string().optional().default('instagram'),
  url: z.string().url('URL de publicación inválida').trim(),
  imagen: z.string().optional().default(''),
  texto: z.string().optional().default(''),
  fecha: z.coerce.date().optional(),
  product_ids: z.array(objectIdSchema).optional().default([])
});

// --- EVENTOS ---
export const createEventSchema = z.object({
  tipo: z.enum(EVENT_TYPES, {
    errorMap: () => ({ message: 'Tipo de evento no permitido' })
  }),
  product_id: objectIdSchema.optional().nullable(),
  sesion: z.string().optional(),
  filtros: z.record(z.any()).optional(),
  utm: z.record(z.any()).optional()
});

// --- ASISTENTE IA ---
export const assistantMessageSchema = z.object({
  mensaje: z.string().min(1, 'El mensaje no puede estar vacío').max(500, 'El mensaje no debe superar los 500 caracteres')
});
