import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app.js';

const ALLOWED_ORIGIN = 'http://localhost:5173';

describe('app', () => {
  it('responde 404 con el formato de error del contrato', async () => {
    const response = await request(app).get('/api/no-existe');
    expect(response.status).toBe(404);
    expect(response.body.error).toMatchObject({ codigo: 'NO_ENCONTRADO' });
  });

  it('permite el origen configurado con credenciales', async () => {
    const response = await request(app).get('/api/no-existe').set('Origin', ALLOWED_ORIGIN);
    expect(response.headers['access-control-allow-origin']).toBe(ALLOWED_ORIGIN);
    expect(response.headers['access-control-allow-credentials']).toBe('true');
  });

  it('rechaza con 403 un origen que no está en CORS_ORIGINS', async () => {
    const response = await request(app).get('/api/no-existe').set('Origin', 'https://otro.example.test');
    expect(response.status).toBe(403);
    expect(response.body.error.codigo).toBe('ORIGEN_NO_PERMITIDO');
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('agrega cabeceras de seguridad e identificador de petición', async () => {
    const response = await request(app).get('/api/no-existe');
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('confía en la cantidad de proxies de TRUST_PROXY', () => {
    expect(app.get('trust proxy')).toBe(1);
  });

  it('responde 400 a un JSON mal formado', async () => {
    const response = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{"email":');
    expect(response.status).toBe(400);
    expect(response.body.error.codigo).toBe('SOLICITUD_INVALIDA');
  });

  it('rechaza operadores de MongoDB en el cuerpo', async () => {
    const response = await request(app).post('/api/auth/login').send({ email: { $ne: null }, password: 'x' });
    expect(response.status).toBe(400);
    expect(response.body.error.codigo).toBe('SOLICITUD_INVALIDA');
  });

  it('GET /health responde 503 sin base de datos', async () => {
    const response = await request(app).get('/health');
    expect(response.status).toBe(503);
    expect(response.body).toMatchObject({ estado: 'degradado', base: 'desconectado' });
  });
});
