import { describe, expect, it } from 'vitest';
import { PROXY_SECRET_HEADER } from '@vintagitozzz/database/constants';
import { BOT_USER_AGENTS, buildRobotsTxt, buildVercelConfig } from './deployConfig';

const API_URL = 'https://api.example.test';
const PRODUCTION = { CORE_API_URL: API_URL, VERCEL_ENV: 'production' };
const routesOf = (env) => buildVercelConfig(env).routes;
const NOINDEX_ROUTE = { src: '/(.*)', headers: { 'X-Robots-Tag': 'noindex, nofollow' }, continue: true };
const botRoute = (routes, src) => routes.find((route) => route.src === src && route.has);

describe('buildRobotsTxt', () => {
  it('en producción permite todo, cierra el panel, el carrito y /dev, y apunta al sitemap del sitio', () => {
    expect(buildRobotsTxt('https://tienda.example.test/', 'production')).toBe(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /carrito',
        'Disallow: /dev',
        '',
        'Sitemap: https://tienda.example.test/sitemap.xml',
        '',
      ].join('\n'),
    );
  });

  it.each(['preview', 'development', undefined])('fuera de producción (VERCEL_ENV %s) cierra todo el sitio', (vercelEnv) => {
    expect(buildRobotsTxt('https://tienda.example.test', vercelEnv)).toBe('User-agent: *\nDisallow: /\n');
  });

  it.each([undefined, '', 'tienda.example.test', 'ftp://tienda.example.test'])('falla con VITE_SITE_URL %s', (siteUrl) => {
    expect(() => buildRobotsTxt(siteUrl, 'production')).toThrow(/VITE_SITE_URL/);
  });
});

describe('buildVercelConfig', () => {
  it('conserva la instalación, el build y la carpeta de salida del monorepo', () => {
    expect(buildVercelConfig(PRODUCTION)).toMatchObject({
      installCommand: 'npm ci',
      buildCommand: 'npm run build',
      outputDirectory: 'frontend/dist',
    });
  });

  it.each(['/sitemap.xml', '/indexnow-key.txt'])('manda %s al Core API para cualquier visitante', (path) => {
    const routes = routesOf({ ...PRODUCTION, CORE_API_URL: `${API_URL}/` });
    expect(routes).toContainEqual({ src: path, dest: `${API_URL}${path}` });
  });

  it('reenvía /api/* al Core API en el mismo origen, con el secreto del proxy tomado del env de Vercel', () => {
    const routes = routesOf({ ...PRODUCTION, CORE_API_URL: `${API_URL}/` });
    expect(routes).toContainEqual({
      src: '/api/(.*)',
      dest: `${API_URL}/api/$1`,
      transforms: [
        { type: 'request.headers', op: 'set', target: { key: PROXY_SECRET_HEADER }, args: '$PROXY_SECRET', env: ['PROXY_SECRET'] },
      ],
    });
  });

  it('el secreto del proxy nunca queda escrito en la configuración', () => {
    expect(JSON.stringify(buildVercelConfig({ ...PRODUCTION, PROXY_SECRET: 'secreto-sintetico' }))).not.toContain('secreto-sintetico');
  });

  it.each([
    ['/', `${API_URL}/api/seo/render/landing`],
    ['/catalogo/([^/]+)', `${API_URL}/api/seo/render/catalogo/$1`],
    ['/catalogo/([^/]+)/([^/]+)', `${API_URL}/api/seo/render/catalogo/$1/$2`],
    ['/prenda/([^/]+)', `${API_URL}/api/seo/render/prenda/$1`],
  ])('a los bots les sirve %s pre-renderizado por el Core API', (src, dest) => {
    expect(botRoute(routesOf(PRODUCTION), src)).toMatchObject({ dest });
  });

  it('reconoce cada bot de la lista por su user-agent real y deja pasar a un navegador', () => {
    const { has } = botRoute(routesOf(PRODUCTION), '/');
    const pattern = new RegExp(`^${has[0].value}$`);
    expect(has[0]).toMatchObject({ type: 'header', key: 'user-agent' });
    expect(BOT_USER_AGENTS).toEqual([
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
    ]);
    expect(pattern.test('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)')).toBe(true);
    expect(pattern.test('WhatsApp/2.23.20.0 A')).toBe(true);
    expect(pattern.test('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 Safari/605.1.15')).toBe(false);
  });

  it('las rutas de bots van antes del sistema de archivos (si no, / sirve index.html) y el fallback SPA al final', () => {
    const routes = routesOf(PRODUCTION);
    const filesystem = routes.findIndex((route) => route.handle === 'filesystem');
    const lastBotRoute = routes.findLastIndex((route) => route.has);
    expect(lastBotRoute).toBeLessThan(filesystem);
    expect(routes.at(-1)).toEqual({ src: '/(.*)', dest: '/index.html' });
    expect(routes.indexOf(routes.at(-1))).toBeGreaterThan(filesystem);
  });

  it('con el mock no hay Core API: solo queda el fallback SPA', () => {
    expect(routesOf({ VITE_API_MOCK: 'true', VERCEL_ENV: 'production' })).toEqual([{ handle: 'filesystem' }, { src: '/(.*)', dest: '/index.html' }]);
  });

  it('el Core API sale de CORE_API_URL y no de VITE_API_URL, que en el navegador queda en el mismo origen', () => {
    expect(() => buildVercelConfig({ VITE_API_URL: API_URL, VERCEL_ENV: 'production' })).toThrow(/CORE_API_URL/);
  });

  it.each([undefined, '', '/api', 'localhost:4000'])('sin mock falla con CORE_API_URL %s', (apiUrl) => {
    expect(() => buildVercelConfig({ CORE_API_URL: apiUrl, VERCEL_ENV: 'production' })).toThrow(/CORE_API_URL/);
  });

  it('en producción no agrega X-Robots-Tag', () => {
    expect(routesOf(PRODUCTION)).not.toContainEqual(NOINDEX_ROUTE);
  });

  it.each(['preview', 'development', undefined])('fuera de producción (VERCEL_ENV %s) todo responde noindex, nofollow', (vercelEnv) => {
    const routes = routesOf({ ...PRODUCTION, VERCEL_ENV: vercelEnv });
    expect(routes[0]).toEqual(NOINDEX_ROUTE);
    expect(routesOf({ VITE_API_MOCK: 'true', VERCEL_ENV: vercelEnv })[0]).toEqual(NOINDEX_ROUTE);
  });
});
