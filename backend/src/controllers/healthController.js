import { ping } from '@vintagitozzz/database';

/** GET /health: 200 con la base conectada, 503 si no responde (TRD §4). */
export async function check(_req, res) {
  const database = await ping();
  res.status(database.ok ? 200 : 503).json({ estado: database.ok ? 'ok' : 'degradado', base: database.estado });
}
