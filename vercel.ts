// Configuración de Vercel (reemplaza a vercel.json). /api/*, el sitemap, la clave de IndexNow y las rutas de bots
// apuntan al Core API de CORE_API_URL; fuera de producción (VERCEL_ENV) todo lleva X-Robots-Tag noindex. Ver
// frontend/scripts/deployConfig.js y el README.
import { buildVercelConfig } from './frontend/scripts/deployConfig.js';

export const config = buildVercelConfig(process.env);
