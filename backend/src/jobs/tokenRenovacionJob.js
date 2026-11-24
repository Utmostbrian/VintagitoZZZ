// Job para renovar token de larga duracion de Instagram
import logger from '../config/logger.js';

export async function renovarTokenInstagram() {
  const log = logger.child({ job: 'renovarTokenInstagram' });
  const token = process.env.INSTAGRAM_ACCESS_TOKEN;

  if (!token) {
    return;
  }

  try {
    const url = new URL('https://graph.instagram.com/refresh_access_token');
    url.searchParams.set('grant_type', 'ig_refresh_token');
    url.searchParams.set('access_token', token);

    const respuesta = await fetch(url.toString());

    if (!respuesta.ok) {
      const cuerpo = await respuesta.text();
      log.warn(
        { status: respuesta.status, body: cuerpo },
        'Fallo al renovar token de Instagram'
      );
      return;
    }

    const datos = await respuesta.json();
    log.info(
      { expires_in: datos.expires_in },
      'Token de Instagram renovado exitosamente. Actualizar variable de entorno manualmente si es necesario.'
    );
  } catch (error) {
    log.error({ err: error }, 'Error al renovar token de Instagram');
  }
}
