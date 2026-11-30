// Configuración de Vercel (reemplaza a vercel.json). Las rutas de bots y del sitemap apuntan al Core API de
// VITE_API_URL, la misma variable que usa el frontend; ver frontend/scripts/deployConfig.js y el README.
import { buildVercelConfig } from './frontend/scripts/deployConfig.js';

export const config = buildVercelConfig(process.env);
