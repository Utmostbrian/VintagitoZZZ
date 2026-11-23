import { http, HttpResponse } from 'msw';
import { env } from '@/lib/env';
import { db } from '../../db';
import { apiPath, errorResponse } from '../../http';
import { currentUser } from '../auth';
import { findOrder, findProduct, isWithin, readRange, requireAdmin } from './financeShared';

// Tipos y formatos admitidos de TRD 3 («documents») y 4.7.
const DOCUMENT_TYPES = ['comprobante_pago', 'recibo_compra', 'factura', 'otro'];
const ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const SIGNED_URL_TTL_MS = 5 * 60_000;
const BYTES_PER_MB = 1024 * 1024;

// shortcut: los archivos subidos viven en memoria del navegador hasta recargar; el Core API los guarda en Cloudinary.
const uploadedFiles = new Map();

function toVisibleDocument(document) {
  const { cloudinary_public_id: _publicId, ...visible } = document;
  return {
    ...visible,
    codigo_orden: db.orders.find((order) => order._id === document.pedido_id)?.codigo_orden ?? null,
    sku: findProduct(document.product_id)?.sku ?? null,
  };
}

function readAmount(value) {
  if (!value) return { amount: null };
  const amount = Number(String(value).replace(',', '.'));
  return Number.isFinite(amount) && amount > 0 ? { amount } : { error: 'El monto debe ser un número mayor a cero' };
}

/** Valida el formulario de subida y devuelve el documento o la respuesta de error (TRD 4.7). */
function buildDocument(form) {
  const file = form.get('archivo');
  if (!file || typeof file === 'string') return { error: errorResponse(422, 'DATOS_INVALIDOS', 'Falta el archivo') };
  if (file.size > env.docsMaxMb * BYTES_PER_MB) {
    return { error: errorResponse(413, 'ARCHIVO_MUY_GRANDE', `El archivo supera ${env.docsMaxMb} MB`) };
  }
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return { error: errorResponse(415, 'TIPO_NO_ADMITIDO', 'Solo se admiten PDF, JPEG o PNG') };
  }
  const type = form.get('tipo');
  if (!DOCUMENT_TYPES.includes(type)) return { error: errorResponse(422, 'DATOS_INVALIDOS', 'Tipo de documento inválido') };
  const orderCode = form.get('codigo_orden');
  const order = orderCode ? findOrder(orderCode) : null;
  if (orderCode && !order) return { error: errorResponse(422, 'DATOS_INVALIDOS', 'El pedido no existe') };
  const sku = form.get('sku');
  const product = sku ? db.products.find((item) => item.sku === sku) : null;
  if (sku && !product) return { error: errorResponse(422, 'DATOS_INVALIDOS', 'La prenda no existe') };
  const { amount, error: amountError } = readAmount(form.get('monto'));
  if (amountError) return { error: errorResponse(422, 'DATOS_INVALIDOS', amountError) };
  const id = `doc-${crypto.randomUUID()}`;
  return {
    file,
    document: {
      _id: id,
      tipo: type,
      nombre_original: file.name,
      resource_type: 'image',
      tamano: file.size,
      fecha_documento: form.get('fecha_documento') ? `${form.get('fecha_documento')}T12:00:00Z` : new Date().toISOString(),
      pedido_id: order?._id ?? null,
      product_id: product?._id ?? null,
      notas: form.get('notas')?.trim() || null,
      monto: amount,
      categoria: amount ? form.get('categoria')?.trim() || null : null,
      subido_por: currentUser().id,
    },
  };
}

export const financeDocumentHandlers = [
  http.get(apiPath('/api/admin/documentos'), ({ request }) => {
    const denied = requireAdmin();
    if (denied) return denied;
    const url = new URL(request.url);
    const type = url.searchParams.get('tipo');
    const orderCode = url.searchParams.get('pedido');
    const orderId = orderCode ? findOrder(orderCode)?._id : null;
    const range = readRange(url);
    const items = db.documents
      .filter((document) => !type || document.tipo === type)
      .filter((document) => !orderCode || document.pedido_id === orderId)
      .filter((document) => isWithin(document.fecha_documento, range))
      .sort((a, b) => new Date(b.fecha_documento) - new Date(a.fecha_documento))
      .map(toVisibleDocument);
    return HttpResponse.json({ items, total: items.length });
  }),

  http.post(apiPath('/api/admin/documentos'), async ({ request }) => {
    const denied = requireAdmin();
    if (denied) return denied;
    const { error, file, document } = buildDocument(await request.formData());
    if (error) return error;
    uploadedFiles.set(document._id, file);
    db.documents.push(document);
    return HttpResponse.json(toVisibleDocument(document), { status: 201 });
  }),

  http.get(apiPath('/api/admin/documentos/:id'), ({ params }) => {
    const denied = requireAdmin();
    if (denied) return denied;
    const document = db.documents.find((item) => item._id === params.id);
    if (!document) return errorResponse(404, 'DOCUMENTO_NO_ENCONTRADO', 'El documento no existe');
    // Los documentos del seed no tienen archivo: se entrega un texto sintético en su lugar.
    const file = uploadedFiles.get(document._id) ?? new Blob([`Documento sintético: ${document.nombre_original}`], { type: 'text/plain' });
    const url = URL.createObjectURL(file);
    setTimeout(() => URL.revokeObjectURL(url), SIGNED_URL_TTL_MS);
    return HttpResponse.json({ url, expira: new Date(Date.now() + SIGNED_URL_TTL_MS).toISOString() });
  }),

  http.delete(apiPath('/api/admin/documentos/:id'), ({ params }) => {
    const denied = requireAdmin();
    if (denied) return denied;
    const index = db.documents.findIndex((item) => item._id === params.id);
    if (index < 0) return errorResponse(404, 'DOCUMENTO_NO_ENCONTRADO', 'El documento no existe');
    db.documents.splice(index, 1);
    uploadedFiles.delete(params.id);
    return new HttpResponse(null, { status: 204 });
  }),
];
