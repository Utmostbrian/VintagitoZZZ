import { PRODUCT_PAGE_SIZE } from '@vintagitozzz/database/constants';
import { HttpResponse } from 'msw';
import { env } from '@/lib/env';

/** Respuesta de error con la forma del TRD §4: { error: { codigo, mensaje, detalles } }. */
export const errorResponse = (status, codigo, mensaje, detalles) =>
  HttpResponse.json({ error: { codigo, mensaje, ...(detalles ? { detalles } : {}) } }, { status });

export const apiPath = (path) => `*${path}`;

/** Chat de WhatsApp del negocio: el Core API lo arma con WHATSAPP_BUSINESS_PHONE. */
export const whatsappChatUrl = () => `https://wa.me/${env.mockWhatsappPhone}`;

export const productPageSize = (limite) => Math.min(Number(limite) || PRODUCT_PAGE_SIZE.default, PRODUCT_PAGE_SIZE.max);

/** Quita los campos que una ruta pública nunca devuelve (TRD §5, «Datos reservados»). */
export function toPublicProduct(product) {
  const { costo: _costo, reservado_orden: _order, ...publicFields } = product;
  return publicFields;
}

export const isReservationExpired = (product, now = new Date()) =>
  product.estado_stock === 'reservada' && product.reservado_hasta && new Date(product.reservado_hasta) < now;

export const effectiveStock = (product, now) => (isReservationExpired(product, now) ? 'disponible' : product.estado_stock);
