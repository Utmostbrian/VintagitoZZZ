import { DASHBOARD_PERIOD_MESSAGE } from '@vintagitozzz/database/dashboard-kpis';
import { afterEach, describe, expect, it } from 'vitest';
import { env } from '@/lib/env';

const API = 'http://localhost';
const PERIOD = { desde: '2026-10-23T00:00:00.000Z', hasta: '2026-11-22T00:00:00.000Z' };

const login = (email) =>
  fetch(`${API}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: env.mockAdminPassword }),
  });

const getDashboard = (query = PERIOD) => fetch(`${API}/api/admin/dashboard?${new URLSearchParams(query)}`);

async function dashboardAsAdmin(query) {
  await login('admin@vintagitozzz.test');
  const response = await getDashboard(query);
  return { status: response.status, body: await response.json() };
}

afterEach(() => fetch(`${API}/api/auth/logout`, { method: 'POST' }));

describe('GET /api/admin/dashboard (mock, RF-27, TRD 4)', () => {
  it('pide sesión (401) y rol de administrador (403)', async () => {
    expect((await getDashboard()).status).toBe(401);
    await login('curador@vintagitozzz.test');
    expect((await getDashboard()).status).toBe(403);
  });

  it('responde 422 si el periodo no es válido', async () => {
    const { status, body } = await dashboardAsAdmin({ desde: 'ayer', hasta: PERIOD.hasta });
    expect(status).toBe(422);
    expect(body.error).toMatchObject({ codigo: 'DATOS_INVALIDOS', mensaje: DASHBOARD_PERIOD_MESSAGE });
  });

  // Cálculo a mano sobre seed/orders.dev.json y seed/catalog.json (35 prendas publicadas el 2026-10-01).
  it('calcula únicamente los tres KPI del wireframe y del cambio 20', async () => {
    const { status, body } = await dashboardAsAdmin();
    expect(status).toBe(200);
    expect(body.kpis.ventas_totales).toEqual({ valor: 280 });
    expect(body.kpis.promedio_periodo).toEqual({ valor: 56, cantidad: 5 });
    expect(body.kpis.mejor_periodo).toEqual({
      valor: 180,
      desde: '2026-10-23T00:00:00.000Z',
      hasta: '2026-10-30T00:00:00.000Z',
      porcentaje: 64.3,
    });
    expect(Object.keys(body.kpis)).toEqual(['ventas_totales', 'promedio_periodo', 'mejor_periodo']);
  });

  it('agrupa las ventas por semana desde el inicio del periodo', async () => {
    const { body } = await dashboardAsAdmin();
    expect(body.ventas_semanales.map((week) => week.monto)).toEqual([180, 100, 0, 0, 0]);
    expect(body.ventas_semanales[0]).toMatchObject({ desde: PERIOD.desde, hasta: '2026-10-30T00:00:00.000Z' });
    expect(body.ventas_semanales.at(-1).hasta).toBe(PERIOD.hasta);
  });

  it('entrega la distribución actual del inventario', async () => {
    const { body } = await dashboardAsAdmin();
    expect(body.inventario).toEqual({ disponibles: 17, reservadas: 5, vendidas: 13, total: 35 });
  });
});
