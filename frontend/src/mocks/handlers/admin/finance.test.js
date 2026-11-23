import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '@/lib/env';
import { db } from '../../db';

const API = 'http://localhost';
const ADMIN_EMAIL = 'admin@vintagitozzz.test';
const CURATOR_EMAIL = 'curador@vintagitozzz.test';
const OCTOBER = { desde: '2026-10-01', hasta: '2026-10-31' };

const login = (email) =>
  fetch(`${API}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: env.mockAdminPassword }),
  });

const get = (path, query = {}) => fetch(`${API}${path}?${new URLSearchParams(query)}`);
const patchOrder = (code, body) =>
  fetch(`${API}/api/admin/pedidos/${code}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
const postForm = (path, fields) => {
  const form = new FormData();
  Object.entries(fields).forEach(([key, value]) => form.append(key, value));
  return fetch(`${API}${path}`, { method: 'POST', body: form });
};
const orderByCode = (code) => db.orders.find((order) => order.codigo_orden === code);
const productBySku = (sku) => db.products.find((product) => product.sku === sku);

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-11-22T12:00:00Z'));
  await login(ADMIN_EMAIL);
});
afterEach(async () => {
  vi.useRealTimers();
  await fetch(`${API}/api/auth/logout`, { method: 'POST' });
});

describe('autorización de Finanzas (TRD §5)', () => {
  it('rechaza al curador con 403', async () => {
    await login(CURATOR_EMAIL);
    expect((await get('/api/admin/pedidos')).status).toBe(403);
  });
});

describe('GET/PATCH /api/admin/pedidos (RF-18)', () => {
  it('filtra la bandeja por estado y fecha y trae el nombre del cliente', async () => {
    const response = await get('/api/admin/pedidos', { estado: 'pendiente', desde: '2026-11-11', hasta: '2026-11-30' });
    const body = await response.json();
    expect(body.items.map((order) => order.codigo_orden)).toEqual(['ORD-2026-814']);
    expect(body.items[0].cliente.nombre).toBe('Valeria Flores');
  });

  it('cambia a confirmado y registra fecha y autor en el historial', async () => {
    const response = await patchOrder('ORD-2026-813', { estado_flujo: 'confirmado' });
    expect(response.status).toBe(200);
    const history = orderByCode('ORD-2026-813').historial_estados;
    expect(history.at(-1)).toMatchObject({ estado: 'confirmado', actor: 'usr-admin' });
  });

  it('responde 409 ante una transición inválida y no cambia el pedido', async () => {
    const response = await patchOrder('ORD-2026-813', { estado_flujo: 'entregado' });
    expect(response.status).toBe(409);
    expect(orderByCode('ORD-2026-813').estado_flujo).toBe('pendiente');
  });

  it('al marcar pagado vende las prendas y al cancelar las libera', async () => {
    await patchOrder('ORD-2026-811', { estado_flujo: 'pagado' });
    expect(productBySku('VTZ-0033').estado_stock).toBe('vendida');
    expect(orderByCode('ORD-2026-811').fecha_pago).toBe('2026-11-22T12:00:00.000Z');
    await patchOrder('ORD-2026-814', { estado_flujo: 'cancelado' });
    expect(productBySku('VTZ-0009').estado_stock).toBe('disponible');
  });

  it('extiende la reserva los minutos configurados', async () => {
    const response = await patchOrder('ORD-2026-813', { extender_reserva: true });
    const expected = new Date(Date.now() + env.mockReservationMinutes * 60_000).toISOString();
    expect((await response.json()).reserva_expira).toBe(expected);
    expect(productBySku('VTZ-0013').reservado_hasta).toBe(expected);
  });

  it('indica qué pedidos admiten extender la reserva', async () => {
    const { items } = await (await get('/api/admin/pedidos')).json();
    const extensible = (code) => items.find((order) => order.codigo_orden === code).reserva_extensible;
    expect([extensible('ORD-2026-813'), extensible('ORD-2026-807')]).toEqual([true, false]);
  });

  it('no extiende la reserva de un pedido pagado (409)', async () => {
    expect((await patchOrder('ORD-2026-807', { extender_reserva: true })).status).toBe(409);
  });
});

describe('GET /api/admin/clientes (RF-19)', () => {
  it('devuelve la ficha con pedidos, origen y segmento, sin teléfono', async () => {
    const body = await (await get('/api/admin/clientes/cli-002')).json();
    expect(body.pedidos.map((order) => order.codigo_orden)).toEqual(['ORD-2026-813', 'ORD-2026-801']);
    expect(body.origen_utm.source).toBe('tiktok');
    expect(body.segmento).toBe('nuevo');
    expect(body).not.toHaveProperty('telefono');
  });

  it('pasa a en_riesgo tras 90 días sin compras', async () => {
    vi.setSystemTime(new Date('2027-01-15T12:00:00Z'));
    expect((await (await get('/api/admin/clientes/cli-002')).json()).segmento).toBe('en_riesgo');
  });

  it('responde 404 si el cliente no existe', async () => {
    expect((await get('/api/admin/clientes/cli-999')).status).toBe(404);
  });
});

describe('/api/admin/documentos (RF-20)', () => {
  const pdf = (bytes = 10) => new File([new Uint8Array(bytes)], 'comprobante.pdf', { type: 'application/pdf' });

  it('sube un PDF vinculado a un pedido y lo encuentra por pedido', async () => {
    const created = await postForm('/api/admin/documentos', { archivo: pdf(), tipo: 'comprobante_pago', codigo_orden: 'ORD-2026-808' });
    expect(created.status).toBe(201);
    const body = await (await get('/api/admin/documentos', { pedido: 'ORD-2026-808' })).json();
    expect(body.items.map((document) => document.nombre_original)).toEqual(['comprobante.pdf']);
  });

  it('responde 413 si supera VITE_DOCS_MAX_MB', async () => {
    const response = await postForm('/api/admin/documentos', { archivo: pdf(env.docsMaxMb * 1024 * 1024 + 1), tipo: 'factura' });
    expect(response.status).toBe(413);
  });

  it('responde 415 si el archivo no es PDF, JPEG ni PNG', async () => {
    const text = new File(['hola'], 'nota.txt', { type: 'text/plain' });
    expect((await postForm('/api/admin/documentos', { archivo: text, tipo: 'factura' })).status).toBe(415);
  });

  it('filtra por tipo y fecha', async () => {
    const body = await (await get('/api/admin/documentos', { tipo: 'factura', desde: '2026-11-01', hasta: '2026-11-30' })).json();
    expect(body.items.map((document) => document._id)).toEqual(['doc-009']);
  });

  it('entrega una URL temporal de 5 minutos', async () => {
    const body = await (await get('/api/admin/documentos/doc-001')).json();
    expect(body.url).toMatch(/^blob:/);
    expect(new Date(body.expira) - Date.now()).toBe(5 * 60_000);
  });
});

describe('GET /api/admin/reportes/:tipo (RF-21)', () => {
  it('calcula KPIs, serie semanal y gastos por categoría de finanzas', async () => {
    const body = await (await get('/api/admin/reportes/finanzas', OCTOBER)).json();
    expect(body.kpis.ingresos.valor).toBe(625);
    expect(body.kpis.gastos.valor).toBe(400);
    expect(body.kpis.ganancia_neta.valor).toBe(225);
    expect(body.kpis.pedidos.valor).toBe(9);
    expect(body.kpis.ingresos.anterior).toBe(0);
    expect(body.serie).toHaveLength(5);
    expect(body.serie[0]).toEqual({ desde: '2026-10-01', hasta: '2026-10-07', ingresos: 160, gastos: 180 });
    expect(body.gastos_por_categoria).toEqual([
      { categoria: 'Inventario', monto: 300 },
      { categoria: 'Paquetería', monto: 75 },
      { categoria: 'Transporte', monto: 25 },
    ]);
  });

  it('exporta CSV con BOM UTF-8 que abre en Excel', async () => {
    const response = await get('/api/admin/reportes/finanzas', { ...OCTOBER, formato: 'csv' });
    expect(response.headers.get('content-type')).toBe('text/csv; charset=utf-8');
    const bytes = new Uint8Array(await response.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(new TextDecoder().decode(bytes)).toContain('Paquetería');
  });

  it('suma las ventas pagadas o entregadas del período filtradas por estilo', async () => {
    const all = await (await get('/api/admin/reportes/ventas', OCTOBER)).json();
    expect(all.resumen.find((item) => item.clave === 'total').valor).toBe(625);
    const product = productBySku('VTZ-0029');
    const filtered = await (await get('/api/admin/reportes/ventas', { ...OCTOBER, estilo: product.estilo })).json();
    expect(filtered.resumen.find((item) => item.clave === 'total').valor).toBeGreaterThan(0);
    expect(filtered.resumen.find((item) => item.clave === 'total').valor).toBeLessThan(625);
  });

  it('excluye de la ganancia las prendas sin costo y las cuenta', async () => {
    productBySku('VTZ-0029').costo = 40;
    orderByCode('ORD-2026-802').items[0].costo_unitario = 40;
    const body = await (await get('/api/admin/reportes/ganancia', OCTOBER)).json();
    expect(body.resumen.find((item) => item.clave === 'ganancia').valor).toBe(75);
    expect(body.resumen.find((item) => item.clave === 'excluidas').valor).toBe(11);
  });

  it('agrupa la antigüedad del inventario disponible por rangos', async () => {
    const body = await (await get('/api/admin/reportes/antiguedad')).json();
    const available = db.products.filter((product) => product.estado_stock === 'disponible').length;
    expect(body.resumen.find((item) => item.clave === '31-60').valor).toBe(available);
  });

  it('responde 404 con un tipo de reporte desconocido', async () => {
    expect((await get('/api/admin/reportes/inexistente')).status).toBe(404);
  });
});

describe('POST /api/admin/importar/ventas (RF-22)', () => {
  const csvFile = (text) => new File([text], 'ventas.csv', { type: 'text/csv' });

  it('importa las filas válidas, informa cada fila fallida y las marca como importadas', async () => {
    const csv = ['fecha;titulo;estilo;tipo;precio;costo', '2026-09-10;Chaqueta vieja;streetwear;camisetas;60;20', '2026-09-11;Sin precio;streetwear;camisetas;;', '2026-09-12;Gorra;inexistente;camisetas;30;'].join('\n');
    const response = await postForm('/api/admin/importar/ventas', { archivo: csvFile(csv) });
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.importadas).toBe(1);
    expect(body.fallidas.map((row) => row.fila)).toEqual([3, 4]);
    const sales = await (await get('/api/admin/reportes/ventas', { desde: '2026-09-01', hasta: '2026-09-30' })).json();
    expect(sales.resumen.find((item) => item.clave === 'importado').valor).toBe(60);
  });

  it('numera la fila rechazada con su línea del archivo aunque haya líneas en blanco', async () => {
    const csv = ['fecha;titulo;estilo;tipo;precio', '2026-09-10;Chaqueta;streetwear;camisetas;60', '', '2026-09-11;Sin precio;streetwear;camisetas;'].join('\n');
    const body = await (await postForm('/api/admin/importar/ventas', { archivo: csvFile(csv) })).json();
    expect(body.fallidas).toEqual([{ fila: 4, error: 'Precio inválido' }]);
  });

  it('acepta una venta de hoy aunque se importe antes del mediodía UTC', async () => {
    vi.setSystemTime(new Date('2026-11-22T11:30:00Z'));
    const csv = ['fecha;titulo;estilo;tipo;precio', '2026-11-22;Chaqueta;streetwear;camisetas;60', '2026-11-23;Mañana;streetwear;camisetas;60'].join('\n');
    const body = await (await postForm('/api/admin/importar/ventas', { archivo: csvFile(csv) })).json();
    expect(body.importadas).toBe(1);
    expect(body.fallidas).toEqual([{ fila: 3, error: 'Fecha inválida o futura' }]);
  });

  it('responde 422 si falta una columna obligatoria', async () => {
    const response = await postForm('/api/admin/importar/ventas', { archivo: csvFile('fecha,titulo\n2026-09-10,Algo') });
    expect(response.status).toBe(422);
  });
});
