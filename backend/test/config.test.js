import { readFileSync } from 'node:fs';
import { parseEnv as parseEnvFile } from 'node:util';
import { describe, expect, it } from 'vitest';
import { parseEnv } from '../src/config/env.js';
import { TEST_ENV } from './setupEnv.js';

const withEnv = (overrides) => ({ ...TEST_ENV, ...overrides });
const IA_SERVICE_URL = 'http://127.0.0.1:8000';
const AI_SERVICE_TOKEN = 'token-sintetico-de-prueba-con-32-caracteres';

describe('parseEnv', () => {
  it('acepta la configuración completa y convierte tipos', () => {
    const config = parseEnv(withEnv({ CORS_ORIGINS: 'http://localhost:5173, https://tienda.example.test' }));
    expect(config.CORS_ORIGINS).toEqual(['http://localhost:5173', 'https://tienda.example.test']);
    expect(config.COOKIE_SECURE).toBe(false);
    expect(config.TRUST_PROXY).toBe(1);
    expect(Object.isFrozen(config)).toBe(true);
  });

  it.each(['WHATSAPP_BUSINESS_PHONE', 'CURRENCY_CODE', 'PRIVACY_NOTICE_VERSION', 'CLOUDINARY_FOLDER', 'MONGODB_DB', 'BREVO_API_KEY', 'MAIL_FROM', 'SITE_URL'])(
    'exige %s sin valor por defecto',
    (name) => {
      expect(() => parseEnv(withEnv({ [name]: undefined }))).toThrow(name);
    },
  );

  it('PROXY_SECRET es opcional: vacía equivale a no definirla y una corta no arranca', () => {
    expect(parseEnv(withEnv({ PROXY_SECRET: undefined })).PROXY_SECRET).toBeUndefined();
    expect(parseEnv(withEnv({ PROXY_SECRET: '' })).PROXY_SECRET).toBeUndefined();
    expect(() => parseEnv(withEnv({ PROXY_SECRET: 'corto' }))).toThrow('PROXY_SECRET');
  });

  it('STORE_LOCALE es es-BO por defecto y rechaza una etiqueta de idioma inválida', () => {
    expect(parseEnv(TEST_ENV).STORE_LOCALE).toBe('es-BO');
    expect(() => parseEnv(withEnv({ STORE_LOCALE: 'es_BO' }))).toThrow('STORE_LOCALE');
  });

  it('rechaza un JWT_SECRET de menos de 32 caracteres', () => {
    expect(() => parseEnv(withEnv({ JWT_SECRET: 'corto' }))).toThrow('JWT_SECRET');
  });

  it('exige cookie segura cuando SameSite es none', () => {
    expect(() => parseEnv(withEnv({ COOKIE_SAME_SITE: 'none', COOKIE_SECURE: 'false' }))).toThrow('COOKIE_SECURE');
    expect(parseEnv(withEnv({ COOKIE_SAME_SITE: 'none', COOKIE_SECURE: 'true' })).COOKIE_SECURE).toBe(true);
  });

  it('exige IA_SERVICE_URL cuando una función de IA está activa', () => {
    expect(() => parseEnv(withEnv({ FEATURE_ASISTENTE: 'true', AI_SERVICE_TOKEN }))).toThrow('IA_SERVICE_URL');
    expect(parseEnv(withEnv({ FEATURE_ASISTENTE: 'true', IA_SERVICE_URL, AI_SERVICE_TOKEN })).FEATURE_ASISTENTE).toBe(true);
  });

  it('exige AI_SERVICE_TOKEN de al menos 32 caracteres cuando una función de IA está activa', () => {
    expect(() => parseEnv(withEnv({ FEATURE_PREDICCION: 'true', IA_SERVICE_URL }))).toThrow('AI_SERVICE_TOKEN');
    expect(() => parseEnv(withEnv({ FEATURE_PREDICCION: 'true', IA_SERVICE_URL, AI_SERVICE_TOKEN: 'corto' })))
      .toThrow('AI_SERVICE_TOKEN');
    expect(parseEnv(withEnv({ FEATURE_PREDICCION: 'true', IA_SERVICE_URL, AI_SERVICE_TOKEN })).AI_SERVICE_TOKEN)
      .toBe(AI_SERVICE_TOKEN);
  });

  it('usa el horizonte y la ventana de historial por defecto de la predicción', () => {
    const config = parseEnv(TEST_ENV);
    expect(config.FORECAST_HORIZON_WEEKS).toBe(4);
    expect(config.FORECAST_HISTORY_WEEKS).toBe(52);
  });

  it('deja GA4 apagado por defecto y espera 3000 ms a Measurement Protocol', () => {
    const config = parseEnv(withEnv({}));
    expect(config.GA4_MEASUREMENT_ID).toBeUndefined();
    expect(config.GA4_API_SECRET).toBeUndefined();
    expect(config.GA4_TIMEOUT_MS).toBe(3000);
  });

  it('rechaza un GA4_TIMEOUT_MS que no es un entero positivo', () => {
    expect(() => parseEnv(withEnv({ GA4_TIMEOUT_MS: '0' }))).toThrow('GA4_TIMEOUT_MS');
  });

  it('exige SITE_URL absoluta y le quita la barra final para armar URLs canónicas', () => {
    expect(() => parseEnv(withEnv({ SITE_URL: 'tienda.example.test' }))).toThrow('SITE_URL');
    expect(parseEnv(withEnv({ SITE_URL: 'https://tienda.example.test/' })).SITE_URL).toBe('https://tienda.example.test');
  });

  it('rechaza un teléfono de WhatsApp con caracteres que no son dígitos', () => {
    expect(() => parseEnv(withEnv({ WHATSAPP_BUSINESS_PHONE: '+591 7000' }))).toThrow('WHATSAPP_BUSINESS_PHONE');
  });

  it('trata INDEXNOW_KEY vacía (como en .env.example) como ausente: arranca sin IndexNow', () => {
    expect(parseEnv(withEnv({ INDEXNOW_KEY: '' })).INDEXNOW_KEY).toBeUndefined();
  });

  it('rechaza una INDEXNOW_KEY con formato inválido', () => {
    expect(() => parseEnv(withEnv({ INDEXNOW_KEY: 'clave con espacios' }))).toThrow('INDEXNOW_KEY');
  });

  it('no arranca con los valores de .env.example', () => {
    const example = parseEnvFile(readFileSync(new URL('../.env.example', import.meta.url), 'utf8'));
    expect(() => parseEnv(example)).toThrow('JWT_SECRET');
  });
});
