import { http, HttpResponse } from 'msw';
import { ROLES } from '@/context/AuthContext';
import { db } from '../../db';
import { apiPath, errorResponse } from '../../http';
import { requireRole } from '../auth';
import { byOrder } from '../site';

/** Perfiles (social_links) de la sección de redes de la landing (RF-28, TRD v1.4 4.5); viven en db.site, que es lo que lee la landing. */

// TRD 4.5: la tienda solo integra Instagram y TikTok.
const SOCIAL_HOSTS = { instagram: 'instagram.com', tiktok: 'tiktok.com' };
const INVALID_URL = 'Pega un enlace https de Instagram o TikTok';
const OTHER_PLATFORM = 'Pega un enlace de la misma red que estás editando';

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
  // Cada perfil es de una red: cambiarla duplicaría la tarjeta de la otra en la tienda.
  if (current && parsed.plataforma !== current.plataforma) return { error: OTHER_PLATFORM };
  return { fields: { ...(current ? {} : { lema: '' }), ...fields, ...parsed } };
}

const PROFILES_PATH = '/api/admin/redes/perfiles';

const profiles = () => {
  db.site.perfiles.forEach((profile) => {
    profile._id ??= `red-${crypto.randomUUID()}`;
  });
  return db.site.perfiles;
};
const guard = () => requireRole([ROLES.admin]);
const notFound = () => errorResponse(404, 'NO_ENCONTRADO', 'El registro no existe');
const invalid = (mensaje) => errorResponse(422, 'DATOS_INVALIDOS', mensaje);

export const socialHandlers = [
  http.get(apiPath(PROFILES_PATH), () => guard() ?? HttpResponse.json([...profiles()].sort(byOrder))),

  http.post(apiPath(PROFILES_PATH), async ({ request }) => {
    const denied = guard();
    if (denied) return denied;
    const { error, fields } = profileFields(await request.json(), null);
    if (error) return invalid(error);
    const nextOrder = Math.max(0, ...profiles().map((profile) => profile.orden)) + 1;
    const created = { _id: `red-${crypto.randomUUID()}`, visible: true, orden: nextOrder, ...fields };
    db.site.perfiles.push(created);
    return HttpResponse.json(created, { status: 201 });
  }),

  http.patch(apiPath(`${PROFILES_PATH}/:id`), async ({ request, params }) => {
    const denied = guard();
    if (denied) return denied;
    const profile = profiles().find((candidate) => candidate._id === params.id);
    if (!profile) return notFound();
    const { error, fields } = profileFields(await request.json(), profile);
    if (error) return invalid(error);
    if (fields.usuario !== undefined && fields.usuario.toLowerCase() !== profile.usuario?.toLowerCase()) profile.captura = null;
    Object.assign(profile, fields);
    return HttpResponse.json(profile);
  }),

  http.delete(apiPath(`${PROFILES_PATH}/:id`), ({ params }) => {
    const denied = guard();
    if (denied) return denied;
    const index = profiles().findIndex((candidate) => candidate._id === params.id);
    if (index === -1) return notFound();
    db.site.perfiles.splice(index, 1);
    return new HttpResponse(null, { status: 204 });
  }),
];
