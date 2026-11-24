import { test, describe, before, after } from 'node:test';
import assert from 'node:assert';
import app from '../../src/app.js';

describe('Pruebas de Integración de API (Health, Rutas Públicas, Manejo de Errores)', () => {
  let server;
  let baseUrl;

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const port = server.address().port;
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise(resolve => server.close(resolve));
    }
  });

  test('GET /health responde status ok o degraded con timestamp', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.ok(res.status === 200 || res.status === 503);
    const body = await res.json();
    assert.ok(body.timestamp);
    assert.ok(body.servicios);
    assert.strictEqual(body.servicios.api, 'up');
  });

  test('Ruta inexistente responde 404 con formato estandarizado TRD { error: { codigo, mensaje } }', async () => {
    const res = await fetch(`${baseUrl}/api/ruta-que-no-existe-12345`);
    assert.strictEqual(res.status, 404);
    const body = await res.json();
    assert.ok(body.error);
    assert.strictEqual(body.error.codigo, 'NO_ENCONTRADO');
  });

  test('POST /api/auth/login sin datos responde 422 VALIDACION_FALLIDA', async () => {
    const res = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    assert.strictEqual(res.status, 422);
    const body = await res.json();
    assert.ok(body.error);
    assert.strictEqual(body.error.codigo, 'VALIDACION_FALLIDA');
    assert.ok(Array.isArray(body.error.detalles));
  });

  test('POST /api/eventos con tipo no permitido responde 422', async () => {
    const res = await fetch(`${baseUrl}/api/eventos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tipo: 'evento_invalido_hacker' })
    });
    assert.strictEqual(res.status, 422);
    const body = await res.json();
    assert.strictEqual(body.error.codigo, 'VALIDACION_FALLIDA');
  });
});
