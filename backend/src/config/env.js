import { PHONE_DIGITS_PATTERN } from '@vintagitozzz/database/constants';
import { z } from 'zod';

function isLocale(locale) {
  try {
    return Intl.getCanonicalLocales(locale).length === 1;
  } catch {
    return false;
  }
}

function isTimeZone(zone) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

const requiredText = z.string().trim().min(1, 'es obligatoria');
const positiveInt = z.coerce.number().int().positive();
const booleanFlag = z.enum(['true', 'false']).transform((value) => value === 'true');
const originList = z.string().transform((value) => value.split(',').map((origin) => origin.trim()).filter(Boolean))
  .pipe(z.array(z.url()).min(1, 'necesita al menos un origen'));

// Los valores por defecto son los del TRD v1.4; los datos del negocio y los secretos no tienen.
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  PORT: positiveInt.default(4000),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  // Secreto compartido con la ruta /api/* de Vercel: solo con él se confía en la IP del visitante que reenvía.
  PROXY_SECRET: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.string().min(32, 'debe tener al menos 32 caracteres').optional(),
  ),
  CORS_ORIGINS: originList,
  COOKIE_SAME_SITE: z.enum(['strict', 'lax', 'none']),
  COOKIE_SECURE: booleanFlag,
  // URL pública de la tienda: canonical, Open Graph y sitemap no dependen del Host que llega al API.
  SITE_URL: z.url().transform((url) => url.replace(/\/+$/, '')),

  MONGODB_URI: requiredText,
  MONGODB_DB: requiredText,

  JWT_SECRET: z.string().min(32, 'debe tener al menos 32 caracteres para HS256'),
  JWT_ACCESS_TTL: requiredText.default('15m'),
  REFRESH_TOKEN_TTL_DAYS: positiveInt.default(7),
  // No viene del TRD: margen para que dos refresh concurrentes con la misma cookie no se tomen por robo.
  REFRESH_REUSE_GRACE_MS: positiveInt.default(10_000),
  LOGIN_MAX_INTENTOS: positiveInt.default(5),
  LOGIN_BLOQUEO_MIN: positiveInt.default(15),
  AUTH_RATE_LIMIT: positiveInt.default(10),
  RESET_CODE_TTL_MIN: positiveInt.default(10),
  RESET_CODE_MAX_INTENTOS: positiveInt.default(5),
  BREVO_API_KEY: requiredText,
  MAIL_FROM: z.email(),

  ORDERS_RATE_LIMIT_PER_MIN: positiveInt.default(10),
  EVENTS_RATE_LIMIT_PER_MIN: positiveInt.default(60),
  ASSISTANT_RATE_LIMIT_PER_MIN: positiveInt.default(20),
  RESERVA_MINUTOS: positiveInt.default(30),
  // Tarjetas de «Nuestras Colecciones» y prendas destacadas que admite la portada (Mi página, limites_portada). Cinco
  // colecciones desde el cambio 45; siguen cinco tras el 49 para que el panel pueda reactivar Y2K o sumar otra.
  COVER_MAX_COLLECTIONS: positiveInt.default(5),
  COVER_MAX_FEATURED: positiveInt.default(6),
  WHATSAPP_BUSINESS_PHONE: z.string().regex(PHONE_DIGITS_PATTERN, 'solo dígitos, con código de país'),
  CURRENCY_CODE: z.string().regex(/^[A-Z]{3}$/, 'código ISO 4217 de tres letras'),
  STORE_TIME_ZONE: z.string().refine(isTimeZone, 'zona horaria IANA, p. ej. America/La_Paz').default('America/La_Paz'),
  // Idioma con que el asistente escribe los montos (separadores y símbolo de CURRENCY_CODE); igual a VITE_LOCALE.
  STORE_LOCALE: z.string().refine(isLocale, 'etiqueta de idioma BCP 47, p. ej. es-BO').default('es-BO'),
  PRIVACY_NOTICE_VERSION: requiredText,

  CLOUDINARY_CLOUD_NAME: requiredText,
  CLOUDINARY_API_KEY: requiredText,
  CLOUDINARY_API_SECRET: requiredText,
  CLOUDINARY_FOLDER: requiredText,
  UPLOAD_MAX_MB: positiveInt.default(5),
  DOCS_MAX_MB: positiveInt.default(10),
  DOCS_URL_TTL_SEC: positiveInt.default(300),

  FEATURE_PREDICCION: booleanFlag.default(false),
  FEATURE_ASISTENTE: booleanFlag.default(false),
  IA_SERVICE_URL: z.url().optional(),
  AI_SERVICE_TOKEN: z.string().min(32, 'debe tener al menos 32 caracteres').optional(),
  AI_TIMEOUT_MS: positiveInt.default(8000),
  FORECAST_HORIZON_WEEKS: positiveInt.default(4),
  FORECAST_HISTORY_WEEKS: positiveInt.default(52),

  GA4_MEASUREMENT_ID: z.string().optional(),
  GA4_API_SECRET: z.string().optional(),
  GA4_TIMEOUT_MS: positiveInt.default(3000),
  INSTAGRAM_ACCESS_TOKEN: z.string().optional(),
  // Formato de clave de IndexNow (indexnow.org/documentation); sin clave (o vacía, como en .env.example), no se
  // avisa a los buscadores.
  INDEXNOW_KEY: z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.string().regex(/^[A-Za-z0-9-]{8,128}$/, 'de 8 a 128 caracteres: letras, números o guiones').optional(),
  ),
  INDEXNOW_TIMEOUT_MS: positiveInt.default(3000),
}).superRefine((env, context) => {
  // Los navegadores descartan una cookie SameSite=None que no sea Secure.
  if (env.COOKIE_SAME_SITE === 'none' && !env.COOKIE_SECURE) {
    context.addIssue({ code: 'custom', path: ['COOKIE_SECURE'], message: 'debe ser true cuando COOKIE_SAME_SITE es none' });
  }
  const iaEnabled = env.FEATURE_PREDICCION || env.FEATURE_ASISTENTE;
  for (const name of ['IA_SERVICE_URL', 'AI_SERVICE_TOKEN']) {
    if (iaEnabled && !env[name]) {
      context.addIssue({ code: 'custom', path: [name], message: 'es obligatoria con FEATURE_PREDICCION o FEATURE_ASISTENTE' });
    }
  }
});

const describeIssue = (issue) => `${issue.path.join('.')}: ${issue.message}`;

/** Valida las variables de entorno (backend/.env.example) y devuelve la configuración congelada. */
export function parseEnv(source) {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Configuración inválida (ver backend/.env.example):\n${result.error.issues.map(describeIssue).join('\n')}`);
  }
  return Object.freeze(result.data);
}

// Único lugar del Core API que lee process.env.
const config = parseEnv(process.env);

export default config;
