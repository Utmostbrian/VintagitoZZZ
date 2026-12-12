import { http, HttpResponse } from 'msw';
import { db } from '../db';
import { apiPath, whatsappChatUrl } from '../http';

export const byOrder = (a, b) => a.orden - b.orden;

/** El seed vincula publicaciones por slug de prenda; la API responde product_ids como social_posts (TRD §3, RF-14). */
function toPublicPost({ productos, ...post }) {
  const productIds = db.products.filter((product) => productos.includes(product.slug)).map((product) => product._id);
  return { ...post, product_ids: productIds };
}

/** GET /api/sitio: imágenes por bloque, perfiles visibles y bloques de portada (TRD §4, RF-26 y RF-28). */
export const siteHandlers = [
  http.get(apiPath('/api/sitio'), () => {
    const { bloques, marcas, categorias_portada, colecciones_portada, perfiles } = db.site;
    return HttpResponse.json({
      moneda: db.currency,
      whatsapp_url: whatsappChatUrl(),
      bloques,
      marcas: [...marcas].sort(byOrder),
      categorias_portada: [...categorias_portada].sort(byOrder),
      colecciones_portada: colecciones_portada.filter((card) => card.visible).sort(byOrder),
      perfiles: perfiles.filter((profile) => profile.visible).sort(byOrder),
    });
  }),

  http.get(apiPath('/api/social/publicaciones'), () => HttpResponse.json(db.site.publicaciones.map(toPublicPost))),
];
