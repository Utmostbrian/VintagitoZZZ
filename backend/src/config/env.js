import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'staging', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  MONGODB_URI: z.string().default('mongodb://127.0.0.1:27017'),
  MONGODB_DB: z.string().default('vintagitozzz_dev'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET debe tener al menos 32 caracteres').default('super_secret_dev_key_at_least_32_characters_long_12345'),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_TTL: z.string().default('7d'),
  LOGIN_MAX_INTENTOS: z.coerce.number().default(5),
  RESERVA_MINUTOS: z.coerce.number().default(30),
  CORS_ORIGINS: z.string().default('http://localhost:5173,http://localhost:3000'),
  WHATSAPP_BUSINESS_PHONE: z.string().regex(/^\d+$/, 'WHATSAPP_BUSINESS_PHONE solo debe contener dígitos').default('59170000000'),
  CLOUDINARY_CLOUD_NAME: z.string().default('vintagito_dev'),
  CLOUDINARY_API_KEY: z.string().default('123456789012345'),
  CLOUDINARY_API_SECRET: z.string().default('abcdefghijklmnopqrstuvwxyz12345'),
  IA_SERVICE_URL: z.string().url().default('http://127.0.0.1:8000'),
  AI_TIMEOUT_MS: z.coerce.number().default(8000),
  LLM_PROVIDER: z.string().default('gemini'),
  GEMINI_API_KEY: z.string().optional().default(''),
  GROQ_API_KEY: z.string().optional().default(''),
  ML_MIN_SEMANAS: z.coerce.number().default(12),
  FEATURE_PREDICCION: z.preprocess((val) => val === 'true' || val === true, z.boolean()).default(true),
  FEATURE_ASISTENTE: z.preprocess((val) => val === 'true' || val === true, z.boolean()).default(true),
  GA4_MEASUREMENT_ID: z.string().optional().default(''),
  GA4_API_SECRET: z.string().optional().default(''),
  INSTAGRAM_ACCESS_TOKEN: z.string().optional().default(''),
  UPLOAD_MAX_MB: z.coerce.number().default(5),
  DOCS_MAX_MB: z.coerce.number().default(10)
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Variables de entorno inválidas:', parsed.error.format());
  process.exit(1);
}

export const env = parsed.data;
