import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI es obligatorio'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET debe tener al menos 32 caracteres para HS256'),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_TTL: z.string().default('7d'),
  LOGIN_MAX_INTENTOS: z.coerce.number().default(5),
  RESERVA_MINUTOS: z.coerce.number().default(30),
  CORS_ORIGINS: z.string().default('http://localhost:5173'),
  WHATSAPP_BUSINESS_PHONE: z.string().regex(/^\d+$/, 'WHATSAPP_BUSINESS_PHONE solo debe contener digitos').default('59170000000'),
  CLOUDINARY_CLOUD_NAME: z.string().default(''),
  CLOUDINARY_API_KEY: z.string().default(''),
  CLOUDINARY_API_SECRET: z.string().default(''),
  IA_SERVICE_URL: z.string().url().default('http://127.0.0.1:8000'),
  AI_TIMEOUT_MS: z.coerce.number().default(8000),
  LLM_PROVIDER: z.enum(['gemini', 'groq']).default('gemini'),
  GEMINI_API_KEY: z.string().default(''),
  GROQ_API_KEY: z.string().default(''),
  ML_MIN_SEMANAS: z.coerce.number().default(12),
  FEATURE_PREDICCION: z.preprocess((val) => val === 'true' || val === true, z.boolean()).default(true),
  FEATURE_ASISTENTE: z.preprocess((val) => val === 'true' || val === true, z.boolean()).default(true),
  GA4_MEASUREMENT_ID: z.string().default(''),
  GA4_API_SECRET: z.string().default(''),
  INSTAGRAM_ACCESS_TOKEN: z.string().default(''),
  UPLOAD_MAX_MB: z.coerce.number().default(5),
  DOCS_MAX_MB: z.coerce.number().default(10),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Error de validacion en variables de entorno:', parsed.error.format());
  process.exit(1);
}

const config = Object.freeze(parsed.data);

export default config;
