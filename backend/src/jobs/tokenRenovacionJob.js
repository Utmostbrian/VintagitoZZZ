import config from '../config/env.js';
import logger from '../config/logger.js';

// Endpoint de Instagram Graph API para extender un token de larga duración.
const INSTAGRAM_REFRESH_URL = 'https://graph.instagram.com/refresh_access_token';

/** Extiende el token; Instagram devuelve uno nuevo que hay que copiar a INSTAGRAM_ACCESS_TOKEN. */
export async function renovarTokenInstagram() {
  const url = new URL(INSTAGRAM_REFRESH_URL);
  url.searchParams.set('grant_type', 'ig_refresh_token');
  url.searchParams.set('access_token', config.INSTAGRAM_ACCESS_TOKEN);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Instagram rechazó la renovación del token con estado ${response.status}`);
  const { expires_in: expiresIn } = await response.json();
  logger.info({ job: 'renovarTokenInstagram', expires_in: expiresIn }, 'Token de Instagram renovado');
}
