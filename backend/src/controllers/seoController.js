import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import config from '../config/env.js';
import logger from '../config/logger.js';
import { SeoService } from '../services/index.js';
import { renderNotFoundPage, renderSeoPage } from '../utils/seoTemplates.js';

const PAGE_CACHE_CONTROL = 'public, s-maxage=3600, stale-while-revalidate=86400';
const NOT_FOUND_HEADING = 'Página no encontrada';

// La página no carga recursos propios: solo imágenes externas y el script de redirección por su hash.
const pageContentSecurityPolicy = (scriptHash) =>
  `default-src 'none'; img-src https:; script-src 'sha256-${scriptHash}'; base-uri 'none'; frame-ancestors 'none'`;

function sendNotFound(res) {
  res.status(404).set('X-Robots-Tag', 'noindex').type('html').send(renderNotFoundPage({ heading: NOT_FOUND_HEADING }));
}

function sendRenderResult(res, result) {
  if (!result) return sendNotFound(res);
  if (result.redirectTo) return res.redirect(301, result.redirectTo);
  const { html, scriptHash } = renderSeoPage(result.page);
  return res
    .set({ 'Cache-Control': PAGE_CACHE_CONTROL, 'Content-Security-Policy': pageContentSecurityPolicy(scriptHash) })
    .type('html')
    .send(html);
}

const renderWith = (render) => async (req, res, next) => {
  try {
    sendRenderResult(res, await render(req.params));
  } catch (error) {
    next(error);
  }
};

export const landing = renderWith(() => SeoService.renderLanding());
export const catalog = renderWith(({ styleSlug, collectionSlug }) =>
  SeoService.renderCatalog(styleSlug, collectionSlug));
export const product = renderWith(({ id }) => SeoService.renderProduct(id));

export async function sitemap(req, res, next) {
  try {
    res.type('application/xml').send(await SeoService.sitemapXml());
  } catch (error) {
    next(error);
  }
}

export async function merchantFeed(req, res, next) {
  let chunks;
  try {
    chunks = await SeoService.merchantFeed();
  } catch (error) {
    return next(error);
  }
  res.set('Cache-Control', PAGE_CACHE_CONTROL).type('application/xml');
  try {
    await pipeline(Readable.from(chunks), res);
  } catch (error) {
    // Con el XML a medias ya no hay 500 posible: cortar la conexión evita que se lea como feed completo.
    logger.warn({ err: error }, 'El feed de Merchant Center se cortó a mitad');
  }
}

export function indexNowKey(req, res) {
  if (!config.INDEXNOW_KEY) return sendNotFound(res);
  return res.type('text/plain').send(config.INDEXNOW_KEY);
}
