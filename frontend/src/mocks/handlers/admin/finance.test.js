import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '@/lib/env';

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
    expect((await get('/api/admin/reportes/finanzas', OCTOBER)).status).toBe(403);
  });
});

describe('GET /api/admin/reportes/finanzas (RF-21)', () => {
  it('calcula KPIs, serie semanal y gastos por categoría de finanzas', async () => {
    const body = await (await get('/api/admin/reportes/finanzas', OCTOBER)).json();
    expect(body.kpis.ingresos.valor).toBe(625);
    expect(body.kpis.gastos.valor).toBe(400);
    expect(body.kpis.ganancia_neta.valor).toBe(225);
    expect(body.kpis.pedidos.valor).toBe(9);
    expect(body.kpis.ingresos.anterior).toBe(0);
    expect(body.serie[0]).toEqual({ desde: '2026-10-01', hasta: '2026-10-07', ingresos: 160, gastos: 180 });
    expect(body.gastos_por_categoria).toEqual([
      { categoria: 'Inventario', monto: 300 },
      { categoria: 'Paquetería', monto: 75 },
      { categoria: 'Transporte', monto: 25 },
    ]);
  });

  it('agrupa la serie en semanas completas y la última absorbe los días sobrantes, como el gráfico del wireframe', async () => {
    const october = await (await get('/api/admin/reportes/finanzas', OCTOBER)).json();
    expect(october.serie.map(({ desde, hasta }) => [desde, hasta])).toEqual([
      ['2026-10-01', '2026-10-07'],
      ['2026-10-08', '2026-10-14'],
      ['2026-10-15', '2026-10-21'],
      ['2026-10-22', '2026-10-31'],
    ]);
    expect(october.serie.reduce((total, week) => total + week.ingresos, 0)).toBe(october.kpis.ingresos.valor);
    const lastWeek = await (await get('/api/admin/reportes/finanzas', { desde: '2026-11-16', hasta: '2026-11-22' })).json();
    expect(lastWeek.serie).toHaveLength(1);
  });

  it('exporta CSV con BOM UTF-8 que abre en Excel', async () => {
    const response = await get('/api/admin/reportes/finanzas', { ...OCTOBER, formato: 'csv' });
    expect(response.headers.get('content-type')).toBe('text/csv; charset=utf-8');
    const bytes = new Uint8Array(await response.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(new TextDecoder().decode(bytes)).toContain('Paquetería');
  });

  it('responde 404 con un tipo de reporte desconocido', async () => {
    expect((await get('/api/admin/reportes/inexistente')).status).toBe(404);
  });
});
