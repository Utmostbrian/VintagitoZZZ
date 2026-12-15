import { env } from '@/lib/env';

/** Error de la API con la forma { error: { codigo, mensaje, detalles } } del TRD §4. */
export class ApiError extends Error {
  constructor(status, body) {
    super(body?.error?.mensaje ?? `Error ${status}`);
    this.status = status;
    this.code = body?.error?.codigo;
    this.details = body?.error?.detalles;
  }
}

// El access token vive solo en memoria (TRD §5: nunca en localStorage).
let accessToken = null;
export const setAccessToken = (token) => {
  accessToken = token;
};

function buildUrl(path, query) {
  const url = new URL(`${env.apiUrl}${path}`, window.location.origin);
  Object.entries(query ?? {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    url.searchParams.set(key, Array.isArray(value) ? value.join(',') : value);
  });
  return url;
}

async function parseBody(response) {
  if (response.status === 204) return null;
  const type = response.headers.get('content-type') ?? '';
  return type.includes('application/json') ? response.json() : response.blob();
}

async function send(path, { method = 'GET', query, body, headers = {}, anonymous = false }) {
  const isForm = body instanceof FormData;
  const response = await fetch(buildUrl(path, query), {
    method,
    credentials: anonymous ? 'omit' : 'include',
    headers: {
      ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}),
      ...(accessToken && !anonymous ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...headers,
    },
    body: body && !isForm ? JSON.stringify(body) : body,
    signal: AbortSignal.timeout(env.apiTimeoutMs),
  });
  return { response, payload: await parseBody(response) };
}

const AUTH_PATH_PREFIX = '/api/auth/';

// Una sola renovación en vuelo: dos POST con la misma cookie compiten por rotarla (StrictMode monta el
// efecto dos veces, o varias peticiones vencen a la vez) y el perdedor recibe 401.
let refreshInFlight = null;
export const refreshSession = () =>
  (refreshInFlight ??= apiRequest(`${AUTH_PATH_PREFIX}refresh`, { method: 'POST' })
    .then((session) => {
      setAccessToken(session.access_token);
      return session;
    })
    .finally(() => {
      refreshInFlight = null;
    }));

// Si otra petición ya renovó el token mientras esta volvía con 401, basta con repetirla.
const renewAfter = (expiredToken) =>
  accessToken !== expiredToken ||
  refreshSession().then(
    () => true,
    () => false,
  );

/**
 * Petición al Core API. `options` acepta method, query, body (JSON o FormData), headers y
 * anonymous. Envía cookies para el refresh token y el access token en Authorization, salvo con
 * anonymous, que no manda ninguno de los dos. El tiempo máximo es holgado porque el plan
 * gratuito de Render tarda en despertar (TRD v1.4 §7). Un 401 con access token renueva la sesión
 * una vez y repite la petición; si la renovación falla, se propaga el 401 original.
 */
export async function apiRequest(path, options = {}) {
  const sentToken = options.anonymous ? null : accessToken;
  let { response, payload } = await send(path, options);
  const canRenew = response.status === 401 && sentToken && !path.startsWith(AUTH_PATH_PREFIX);
  if (canRenew && (await renewAfter(sentToken))) {
    ({ response, payload } = await send(path, options));
  }
  if (!response.ok) throw new ApiError(response.status, payload);
  return payload;
}
