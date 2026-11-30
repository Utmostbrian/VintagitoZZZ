import config from '../config/env.js';
import logger from '../config/logger.js';
import { productUrl, siteUrl } from '../utils/siteUrls.js';

// Protocolo IndexNow (indexnow.org/documentation): el endpoint compartido reparte el aviso a todos los
// buscadores adheridos, y un POST admite hasta 10.000 URLs.
const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';
const MAX_URLS_PER_REQUEST = 10_000;
export const INDEXNOW_KEY_PATH = '/indexnow-key.txt';

async function submitUrls(urlList) {
  try {
    const response = await fetch(INDEXNOW_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: new URL(config.SITE_URL).host,
        key: config.INDEXNOW_KEY,
        keyLocation: siteUrl(INDEXNOW_KEY_PATH),
        urlList,
      }),
      signal: AbortSignal.timeout(config.INDEXNOW_TIMEOUT_MS),
    });
    if (!response.ok) logger.warn({ status: response.status }, 'IndexNow rechazó el aviso de URLs');
  } catch (error) {
    logger.warn({ err: error }, 'IndexNow no respondió');
  }
}

class IndexNowService {
  /**
   * Avisa a los buscadores que cambiaron estas prendas. Best-effort: quien llama no espera la respuesta,
   * los errores solo se registran, y sin INDEXNOW_KEY no hace nada.
   */
  async notifyProductsChanged(productIds) {
    if (!config.INDEXNOW_KEY) return;
    const urls = productIds.map(productUrl);
    for (let start = 0; start < urls.length; start += MAX_URLS_PER_REQUEST) {
      await submitUrls(urls.slice(start, start + MAX_URLS_PER_REQUEST));
    }
  }
}

export default new IndexNowService();
