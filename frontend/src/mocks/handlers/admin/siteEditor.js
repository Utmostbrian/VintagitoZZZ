import { http, HttpResponse } from 'msw';
import { env } from '@/lib/env';
import { imageUploadProblem } from '@/lib/imageUpload';
import { db } from '../../db';
import { apiPath, errorResponse } from '../../http';
import { requireRole } from '../auth';

const ADMIN_ONLY = ['admin'];

const isFilledText = (value) => typeof value === 'string' && value.trim() !== '';
const withOrder = (items) => items.map((item, index) => ({ ...item, orden: index + 1 }));

const adminSiteView = () => ({
  bloques: db.site.bloques,
  limites_portada: db.site.limites_portada,
  marcas: db.site.marcas,
  colecciones_portada: db.site.colecciones_portada,
});

function imageError(file, altText) {
  if (!(file instanceof File)) return errorResponse(422, 'DATOS_INVALIDOS', 'Falta el archivo de imagen');
  if (!isFilledText(altText)) return errorResponse(422, 'DATOS_INVALIDOS', 'El texto alternativo es obligatorio');
  const problem = imageUploadProblem(file);
  if (problem === 'type') return errorResponse(415, 'TIPO_NO_ADMITIDO', 'Solo se admiten imágenes JPEG, PNG o WebP');
  if (problem === 'size') return errorResponse(413, 'ARCHIVO_GRANDE', `La imagen supera ${env.uploadMaxMb} MB`);
  return null;
}

function siteContentError({ marcas, colecciones_portada: covers, destacados }) {
  const limits = db.site.limites_portada;
  const styleSlugs = new Set(db.styles.map((style) => style.slug));
  const publishedIds = new Set(db.products.filter((product) => product.estado_publicacion === 'publicada').map((product) => product._id));
  if (marcas && !marcas.every((brand) => isFilledText(brand.nombre) && isFilledText(brand.imagen))) {
    return 'Cada marca necesita nombre e imagen';
  }
  if (covers && (covers.length > limits.colecciones || !covers.every((card) => styleSlugs.has(card.estilo) && isFilledText(card.cloudinary_public_id)))) {
    return `La portada admite hasta ${limits.colecciones} colecciones con estilo e imagen`;
  }
  if (destacados && (destacados.length > limits.destacados || !destacados.every((item) => publishedIds.has(item.product_id)))) {
    return `La portada admite hasta ${limits.destacados} prendas publicadas`;
  }
  return null;
}

/** Fija el orden manual y conserva el periodo de las prendas que ya estaban destacadas (RF-06). */
function applyFeatured(featured, now) {
  const byProduct = new Map(featured.map((item, index) => [item.product_id, { ...item, orden: index + 1 }]));
  db.products.forEach((product) => {
    const chosen = byProduct.get(product._id);
    if (!chosen) {
      product.destacado = null;
      return;
    }
    const { product_id: _productId, ...period } = chosen;
    product.destacado = { desde: now, hasta: null, ...product.destacado, ...period };
  });
}

/** Sección «Mi página» del panel (P-14, RF-06 y RF-26). Lo guardado se ve en GET /api/sitio. */
export const siteEditorHandlers = [
  http.get(apiPath('/api/admin/sitio'), () => requireRole(ADMIN_ONLY) ?? HttpResponse.json(adminSiteView())),

  http.put(apiPath('/api/admin/sitio/imagenes/:bloque'), async ({ params, request }) => {
    const denied = requireRole(ADMIN_ONLY);
    if (denied) return denied;
    const form = await request.formData();
    const file = form.get('archivo');
    const altText = form.get('texto_alternativo');
    const invalid = imageError(file, altText);
    if (invalid) return invalid;
    const image = { cloudinary_public_id: `site/${params.bloque}-${Date.now()}`, texto_alternativo: altText.trim() };
    if (db.site.bloques[params.bloque]) Object.assign(db.site.bloques[params.bloque], image);
    return HttpResponse.json({ bloque: params.bloque, ...image });
  }),

  http.patch(apiPath('/api/admin/sitio'), async ({ request }) => {
    const denied = requireRole(ADMIN_ONLY);
    if (denied) return denied;
    const content = await request.json();
    const invalid = siteContentError(content);
    if (invalid) return errorResponse(422, 'DATOS_INVALIDOS', invalid);
    if (content.marcas) db.site.marcas = withOrder(content.marcas);
    if (content.colecciones_portada) db.site.colecciones_portada = withOrder(content.colecciones_portada);
    if (content.destacados) applyFeatured(content.destacados, new Date().toISOString());
    return HttpResponse.json(adminSiteView());
  }),
];
