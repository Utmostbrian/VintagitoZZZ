import { z } from 'zod';

const TIPOS_PERMITIDOS = [
  'page_view',
  'producto_visto',
  'pedido_iniciado',
  'pedido_completado',
  'click_whatsapp',
  'click_social',
  'scroll_depth',
  'busqueda',
];

export const eventoSchema = z.object({
  tipo: z
    .enum(TIPOS_PERMITIDOS, {
      errorMap: () => ({
        message: `El tipo debe ser uno de: ${TIPOS_PERMITIDOS.join(', ')}`,
      }),
    }),
  payload: z
    .record(z.unknown())
    .optional(),
  timestamp: z
    .string()
    .datetime({ offset: true })
    .optional(),
  ga_client_id: z
    .string()
    .max(100)
    .trim()
    .optional(),
});
