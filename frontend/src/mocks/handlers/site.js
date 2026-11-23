import { http, HttpResponse } from 'msw';
import { db } from '../db';
import { apiPath } from '../http';

export const byOrder = (a, b) => a.orden - b.orden;

/** GET /api/sitio: imágenes por bloque, perfiles visibles y bloques de portada (TRD §4, RF-26 y RF-28). */
export const siteHandlers = [
  http.get(apiPath('/api/sitio'), () => {
    const { bloques, marcas, categorias_portada, colecciones_portada, perfiles } = db.site;
    return HttpResponse.json({
      moneda: db.currency,
      bloques,
      marcas: [...marcas].sort(byOrder),
      categorias_portada: [...categorias_portada].sort(byOrder),
      colecciones_portada: colecciones_portada.filter((card) => card.visible).sort(byOrder),
      perfiles: perfiles.filter((profile) => profile.visible).sort(byOrder),
    });
  }),

  http.get(apiPath('/api/social/publicaciones'), () =>
    HttpResponse.json(db.site.publicaciones.filter((post) => post.visible).sort(byOrder)),
  ),
];
