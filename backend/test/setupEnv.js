// Valores sintéticos: la configuración se valida al importar src/config/env.js.
export const TEST_ENV = {
  NODE_ENV: 'test',
  LOG_LEVEL: 'silent',
  MONGODB_URI: 'mongodb://127.0.0.1:27017',
  MONGODB_DB: 'vintagitozzz_test',
  JWT_SECRET: 'test-only-secret-with-more-than-32-characters',
  CORS_ORIGINS: 'http://localhost:5173',
  SITE_URL: 'https://tienda.example.test',
  COOKIE_SAME_SITE: 'lax',
  COOKIE_SECURE: 'false',
  TRUST_PROXY: '1',
  PROXY_SECRET: 'secreto-sintetico-del-proxy-de-la-tienda-32',
  AUTH_RATE_LIMIT: '100',
  ORDERS_RATE_LIMIT_PER_MIN: '100',
  WHATSAPP_BUSINESS_PHONE: '59100000001',
  CURRENCY_CODE: 'XTS',
  PRIVACY_NOTICE_VERSION: 'aviso-test-1',
  CLOUDINARY_CLOUD_NAME: 'test-cloud',
  CLOUDINARY_API_KEY: 'test-key',
  CLOUDINARY_API_SECRET: 'test-secret',
  CLOUDINARY_FOLDER: 'vintagitozzz-test',
  BREVO_API_KEY: 'test-brevo-key',
  MAIL_FROM: 'no-reply@example.test',
};

Object.assign(process.env, TEST_ENV);
