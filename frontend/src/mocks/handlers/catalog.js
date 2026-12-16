import { http, HttpResponse } from 'msw';
import { db } from '../db';
import { apiPath, effectiveStock, errorResponse, productPageSize, toPublicProduct } from '../http';

const splitList = (value) => (value ? value.split(',').filter(Boolean) : []);
const isActiveStyle = (style) => style.activo;
const isActiveCollection = (collection) => collection.activa;
// Como ProductoService.listar: un estilo o colección inactivos no filtran, igual que un slug que no existe (cambio 50).
const slugsToIds = (slugs, collection, isVisible = () => true) =>
  new Set(collection.filter((item) => slugs.includes(item.slug) && isVisible(item)).map((item) => item._id));

// Como collectionMembersMatch del Core API: los SKU que lista la colección o, si no lista ninguno, las prendas
// asignadas a ella (cambio 55).
function collectionMembers(slugs) {
  const collections = db.collections.filter((item) => slugs.includes(item.slug) && isActiveCollection(item));
  const listed = new Set(collections.flatMap((item) => item.prendas ?? []));
  const unlisted = new Set(collections.filter((item) => !item.prendas?.length).map((item) => item._id));
  return (product) => listed.has(product.sku) || unlisted.has(product.coleccion_id);
}

const SORTERS = {
  novedad: (a, b) => b.fecha_publicacion.localeCompare(a.fecha_publicacion) || a.sku.localeCompare(b.sku),
  precio_asc: (a, b) => a.precio - b.precio || a.sku.localeCompare(b.sku),
  precio_desc: (a, b) => b.precio - a.precio || a.sku.localeCompare(b.sku),
};

// Como ProductoService.obtener del Core API: estilo, colección y tipo llegan poblados con { _id, nombre, slug } y un
// estilo o colección inactivos llegan como null (activeTaxonomy.js, cambio 50).
const taxonomyRef = (collection, id, isActive = () => true) => {
  const item = collection.find((entry) => entry._id === id && isActive(entry));
  return item ? { _id: item._id, nombre: item.nombre, slug: item.slug } : null;
};
const populateTaxonomies = (product) => ({
  estilo_id: taxonomyRef(db.styles, product.estilo_id, isActiveStyle),
  coleccion_id: taxonomyRef(db.collections, product.coleccion_id, isActiveCollection),
  tipo_id: taxonomyRef(db.types, product.tipo_id),
});
/** Como el listado, los destacados y el listado del panel: el populate simple también trae estilos y colecciones inactivos. */
export const listedTaxonomies = (product) => ({
  estilo_id: taxonomyRef(db.styles, product.estilo_id),
  coleccion_id: taxonomyRef(db.collections, product.coleccion_id),
  tipo_id: taxonomyRef(db.types, product.tipo_id),
});

function readFilters(url) {
  const params = url.searchParams;
  return {
    estilo: splitList(params.get('estilo')),
    coleccion: splitList(params.get('coleccion')),
    tipo: splitList(params.get('tipo')),
    talla: splitList(params.get('talla')),
    estado: splitList(params.get('estado')),
    precio_min: params.get('precio_min') ? Number(params.get('precio_min')) : null,
    precio_max: params.get('precio_max') ? Number(params.get('precio_max')) : null,
    q: params.get('q')?.trim().toLowerCase() ?? '',
    orden: SORTERS[params.get('orden')] ? params.get('orden') : 'novedad',
  };
}

function matchesFilters(product, filters, ids) {
  const stock = effectiveStock(product);
  return (
    product.estado_publicacion === 'publicada' &&
    (!filters.estilo.length || ids.styles.has(product.estilo_id)) &&
    (!filters.coleccion.length || ids.isCollectionMember(product)) &&
    (!filters.tipo.length || ids.types.has(product.tipo_id)) &&
    (!filters.talla.length || filters.talla.includes(product.talla_etiqueta)) &&
    (!filters.estado.length ? stock !== 'vendida' : filters.estado.includes(stock)) &&
    (filters.precio_min === null || product.precio >= filters.precio_min) &&
    (filters.precio_max === null || product.precio <= filters.precio_max) &&
    (!filters.q || `${product.sku} ${product.titulo} ${product.descripcion ?? ''}`.toLowerCase().includes(filters.q))
  );
}

/** Tarjeta del listado: solo los campos que muestra (TRD §7, «Resiliencia»). */
const toCard = (product) => ({
  _id: product._id,
  sku: product.sku,
  titulo: product.titulo,
  precio: product.precio,
  talla_etiqueta: product.talla_etiqueta,
  estado_stock: effectiveStock(product),
  ...listedTaxonomies(product),
  imagenes: product.imagenes.slice(0, 1),
});

function paginate(items, url) {
  const limit = productPageSize(url.searchParams.get('limite'));
  const cursor = url.searchParams.get('cursor');
  const start = cursor ? items.findIndex((item) => item._id === cursor) + 1 : 0;
  const page = items.slice(start, start + limit);
  const hasMore = start + limit < items.length;
  return { page, nextCursor: hasMore ? page.at(-1)._id : null };
}

export const catalogHandlers = [
  http.get(apiPath('/api/estilos'), () =>
    HttpResponse.json(
      db.styles
        .filter(isActiveStyle)
        .map((style) => ({
          ...style,
          colecciones: db.collections.filter((collection) => collection.estilo_id === style._id && isActiveCollection(collection)),
        })),
    ),
  ),

  http.get(apiPath('/api/tipos'), () => HttpResponse.json(db.types)),

  http.get(apiPath('/api/productos/destacados'), () =>
    HttpResponse.json(
      db.products
        .filter((product) => product.estado_publicacion === 'publicada' && product.destacado)
        .sort((a, b) => a.destacado.orden - b.destacado.orden)
        .map(toCard),
    ),
  ),

  http.post(apiPath('/api/productos/disponibilidad'), async ({ request }) => {
    const { ids } = await request.json();
    if (!Array.isArray(ids)) return errorResponse(422, 'DATOS_INVALIDOS', 'ids debe ser una lista');
    const byId = new Map(db.products.map((product) => [product._id, product]));
    return HttpResponse.json(
      ids.map((id) => {
        const product = byId.get(id);
        const visible = product?.estado_publicacion === 'publicada';
        return { id, estado_stock: visible ? effectiveStock(product) : 'vendida' };
      }),
    );
  }),

  http.get(apiPath('/api/productos/:id'), ({ params }) => {
    const product = db.products.find((item) => item._id === params.id && item.estado_publicacion === 'publicada');
    if (!product) return errorResponse(404, 'NO_ENCONTRADO', 'La prenda no existe');
    const posts = db.site.publicaciones.filter((post) => post.productos.includes(product.slug));
    return HttpResponse.json({
      ...toPublicProduct(product),
      ...populateTaxonomies(product),
      estado_stock: effectiveStock(product),
      publicaciones: posts,
    });
  }),

  http.get(apiPath('/api/productos'), ({ request }) => {
    const url = new URL(request.url);
    const filters = readFilters(url);
    const ids = {
      styles: slugsToIds(filters.estilo, db.styles, isActiveStyle),
      isCollectionMember: collectionMembers(filters.coleccion),
      types: slugsToIds(filters.tipo, db.types),
    };
    const matches = db.products.filter((product) => matchesFilters(product, filters, ids)).sort(SORTERS[filters.orden]);
    const { page, nextCursor } = paginate(matches, url);
    return HttpResponse.json({ items: page.map(toCard), total: matches.length, siguiente_cursor: nextCursor, filtros: filters });
  }),
];
