/**
 * Configuración que se arma en tiempo de build a partir de las variables del entorno: el robots.txt
 * (plugin de vite.config.js) y las rutas de Vercel (vercel.ts en la raíz). Ningún dominio vive en el código.
 */
import { PROXY_SECRET_HEADER } from '@vintagitozzz/database/constants';

/** Bots que reciben el HTML pre-renderizado por el Core API, con el texto exacto de su user-agent. */
export const BOT_USER_AGENTS = [
  'Googlebot',
  'bingbot',
  'WhatsApp',
  'facebookexternalhit',
  'Facebot',
  'Twitterbot',
  'Discordbot',
  'LinkedInBot',
  'Slackbot',
  'TelegramBot',
  'Applebot',
];

const DISALLOWED_PATHS = ['/admin', '/carrito', '/dev'];

// Solo producción se indexa; staging, las vistas previas y los builds locales quedan fuera de los buscadores.
const isProduction = (vercelEnv) => vercelEnv === 'production';
const NOINDEX_ROUTE = { src: '/(.*)', headers: { 'X-Robots-Tag': 'noindex, nofollow' }, continue: true };

function absoluteUrl(value, name) {
  if (!/^https?:\/\/[^/]+/.test(value ?? '')) {
    throw new Error(`${name} debe ser una URL absoluta http(s); hoy vale «${value ?? ''}» (ver frontend/.env.example)`);
  }
  return value.replace(/\/+$/, '');
}

export function buildRobotsTxt(siteUrl, vercelEnv) {
  const origin = absoluteUrl(siteUrl, 'VITE_SITE_URL');
  if (!isProduction(vercelEnv)) return 'User-agent: *\nDisallow: /\n';
  return [
    'User-agent: *',
    'Allow: /',
    ...DISALLOWED_PATHS.map((path) => `Disallow: ${path}`),
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    '',
  ].join('\n');
}

// Vercel pone el valor de PROXY_SECRET de su env al reenviar; el secreto nunca queda en esta configuración.
const PROXY_SECRET_TRANSFORM = {
  type: 'request.headers',
  op: 'set',
  target: { key: PROXY_SECRET_HEADER },
  args: '$PROXY_SECRET',
  env: ['PROXY_SECRET'],
};

function coreApiRoutes(apiUrl) {
  const api = absoluteUrl(apiUrl, 'CORE_API_URL');
  const fromBot = [{ type: 'header', key: 'user-agent', value: `.*(${BOT_USER_AGENTS.join('|')}).*` }];
  return [
    // El navegador habla con el API en el mismo origen: así la cookie de refresh es de primera parte (Safari
    // bloquea las de terceros) y el Core API ve la IP del visitante gracias al secreto del proxy.
    { src: '/api/(.*)', dest: `${api}/api/$1`, transforms: [PROXY_SECRET_TRANSFORM] },
    // Rutas que el Core API sirve a cualquier visitante; IndexNow verifica su clave en el host de la tienda.
    ...['/sitemap.xml', '/indexnow-key.txt'].map((path) => ({ src: path, dest: `${api}${path}` })),
    { src: '/', has: fromBot, dest: `${api}/api/seo/render/landing` },
    { src: '/catalogo/([^/]+)', has: fromBot, dest: `${api}/api/seo/render/catalogo/$1` },
    { src: '/catalogo/([^/]+)/([^/]+)', has: fromBot, dest: `${api}/api/seo/render/catalogo/$1/$2` },
    { src: '/prenda/([^/]+)', has: fromBot, dest: `${api}/api/seo/render/prenda/$1` },
  ];
}

/**
 * Se usa `routes` y no `rewrites` porque Vercel resuelve el sistema de archivos antes que los rewrites y
 * «/» ya es index.html: solo una ruta previa a `handle: filesystem` puede mandar a los bots al Core API.
 * El Core API sale de CORE_API_URL, que no lleva el prefijo VITE_ y no llega al bundle. Con el mock
 * (VITE_API_MOCK=true) no hay Core API al que mandar nada y queda solo el fallback SPA.
 */
export function buildVercelConfig(env) {
  return {
    installCommand: 'npm ci',
    buildCommand: 'npm run build',
    outputDirectory: 'frontend/dist',
    routes: [
      ...(isProduction(env.VERCEL_ENV) ? [] : [NOINDEX_ROUTE]),
      ...(env.VITE_API_MOCK === 'true' ? [] : coreApiRoutes(env.CORE_API_URL)),
      { handle: 'filesystem' },
      { src: '/(.*)', dest: '/index.html' },
    ],
  };
}
