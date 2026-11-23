import { http, HttpResponse } from 'msw';
import { ROLES } from '@/context/AuthContext';
import { db } from '../../db';
import { apiPath, errorResponse } from '../../http';
import { requireRole } from '../auth';
import { byOrder } from '../site';

/**
 * Perfiles (social_links) y publicaciones (social_posts) de la sección de redes de la landing
 * (RF-14, RF-28, TRD v1.4 4.5). Los dos viven en db.site, que es lo que lee la landing.
 */

// TRD 4.5: la tienda solo integra Instagram y TikTok.
const SOCIAL_HOSTS = { instagram: 'instagram.com', tiktok: 'tiktok.com' };
const INVALID_URL = 'Pega un enlace https de Instagram o TikTok';
const UNKNOWN_PRODUCT = 'Alguna prenda vinculada no existe';

function parseSocialUrl(value) {
  let url;
  try {
    url = new URL(String(value).trim());
  } catch {
    return null;
  }
  const isHost = (host) => url.hostname === host || url.hostname.endsWith(`.${host}`);
  const plataforma = Object.keys(SOCIAL_HOSTS).find((platform) => isHost(SOCIAL_HOSTS[platform]));
  if (url.protocol !== 'https:' || !plataforma) return null;
  const [firstSegment = ''] = url.pathname.split('/').filter(Boolean);
  return { url: url.href, plataforma, usuario: firstSegment.replace(/^@/, '') };
}

function displayFields({ visible, orden }) {
  if (visible !== undefined && typeof visible !== 'boolean') return { error: 'visible debe ser verdadero o falso' };
  if (orden !== undefined && !Number.isInteger(orden)) return { error: 'orden debe ser un número entero' };
  return { fields: { ...(visible !== undefined && { visible }), ...(orden !== undefined && { orden }) } };
}

function profileFields(body, current) {
  const { error, fields } = displayFields(body);
  if (error) return { error };
  if (body.lema !== undefined) fields.lema = String(body.lema).trim();
  if (body.url === undefined && current) return { fields };
  const parsed = parseSocialUrl(body.url);
  if (!parsed) return { error: INVALID_URL };
  return { fields: { ...(current ? {} : { lema: '' }), ...fields, ...parsed } };
}

const productsById = (ids) => ids.map((id) => db.products.find((product) => product._id === id));

function postFields(body, current) {
  const { error, fields } = displayFields(body);
  if (error) return { error };
  ['texto', 'titulo'].forEach((key) => body[key] !== undefined && (fields[key] = String(body[key]).trim()));
  if (body.product_ids !== undefined) {
    const products = Array.isArray(body.product_ids) ? productsById(body.product_ids) : [undefined];
    if (products.some((product) => !product)) return { error: UNKNOWN_PRODUCT };
    fields.productos = products.map((product) => product.slug);
    if (!current) fields.imagen = products[0]?.imagenes[0] ?? null;
  }
  if (body.url === undefined && current) return { fields };
  const parsed = parseSocialUrl(body.url);
  if (!parsed) return { error: INVALID_URL };
  return { fields: { ...(current ? {} : { origen: 'manual', texto: '', productos: [], imagen: null }), ...fields, url: parsed.url, plataforma: parsed.plataforma } };
}

// El seed guarda las prendas por slug; la API habla en product_ids como social_posts (TRD §3).
function postToApi({ productos, ...post }) {
  const productIds = db.products.filter((product) => productos.includes(product.slug)).map((product) => product._id);
  return { ...post, product_ids: productIds };
}

function crudHandlers({ path, prefix, items, buildFields, toApi = (item) => item }) {
  const all = () => {
    items().forEach((item) => {
      item._id ??= `${prefix}-${crypto.randomUUID()}`;
    });
    return items();
  };
  const guard = () => requireRole([ROLES.admin]);
  const notFound = () => errorResponse(404, 'NO_ENCONTRADO', 'El registro no existe');
  const invalid = (mensaje) => errorResponse(422, 'DATOS_INVALIDOS', mensaje);

  return [
    http.get(apiPath(path), () => guard() ?? HttpResponse.json([...all()].sort(byOrder).map(toApi))),

    http.post(apiPath(path), async ({ request }) => {
      const denied = guard();
      if (denied) return denied;
      const { error, fields } = buildFields(await request.json(), null);
      if (error) return invalid(error);
      const nextOrder = Math.max(0, ...all().map((item) => item.orden)) + 1;
      const created = { _id: `${prefix}-${crypto.randomUUID()}`, visible: true, orden: nextOrder, ...fields };
      items().push(created);
      return HttpResponse.json(toApi(created), { status: 201 });
    }),

    http.patch(apiPath(`${path}/:id`), async ({ request, params }) => {
      const denied = guard();
      if (denied) return denied;
      const item = all().find((candidate) => candidate._id === params.id);
      if (!item) return notFound();
      const { error, fields } = buildFields(await request.json(), item);
      if (error) return invalid(error);
      Object.assign(item, fields);
      return HttpResponse.json(toApi(item));
    }),

    http.delete(apiPath(`${path}/:id`), ({ params }) => {
      const denied = guard();
      if (denied) return denied;
      const index = all().findIndex((candidate) => candidate._id === params.id);
      if (index === -1) return notFound();
      items().splice(index, 1);
      return new HttpResponse(null, { status: 204 });
    }),
  ];
}

export const socialHandlers = [
  ...crudHandlers({ path: '/api/admin/redes/perfiles', prefix: 'red', items: () => db.site.perfiles, buildFields: profileFields }),
  ...crudHandlers({
    path: '/api/admin/social/publicaciones',
    prefix: 'soc',
    items: () => db.site.publicaciones,
    buildFields: postFields,
    toApi: postToApi,
  }),
];
