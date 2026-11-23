import { afterEach, describe, expect, it } from 'vitest';
import { env } from '@/lib/env';
import { db } from '../../db';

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
    expect(body.error.codigo).toBe('DATOS_INVALIDOS');
  });

  // Cálculo a mano sobre seed/orders.dev.json y seed/catalog.json (35 prendas publicadas el 2026-10-01).
  it('calcula los KPI del periodo y del periodo anterior con las reglas de reportes del PRD', async () => {
    const { status, body } = await dashboardAsAdmin();
    expect(status).toBe(200);
    expect(body.periodo_anterior).toEqual({ desde: '2026-09-23T00:00:00.000Z', hasta: PERIOD.desde });
    // Ventas: pagado o entregado según fecha de pago. ORD-807 a 810 = 45 + 45 + 90 + 100; ORD-801 a 806 = 445.
    expect(body.kpis.ventas).toEqual({ valor: 280, anterior: 445 });
    // Pendientes al cierre: ORD-813 y 814 (los confirmados no cuentan).
    expect(body.kpis.pedidos_pendientes).toEqual({ valor: 2, anterior: 0 });
    // Disponibles: 35 − 13 vendidas − 5 reservadas; al cierre anterior, 35 − 8 vendidas.
    expect(body.kpis.prendas_disponibles).toEqual({ valor: 17, anterior: 27 });
    // Sell-through: 5 vendidas / 27 en stock en el periodo; anterior 8 / 35.
    expect(body.kpis.sell_through).toEqual({ valor: 18.5, anterior: 22.9 });
    expect(body.kpis.prendas_antiguas).toEqual({ valor: 0, anterior: 0, umbral_dias: 60 });
  });

  it('excluye de la ganancia las prendas sin costo e informa cuántas quedaron fuera', async () => {
    db.orders.find((order) => order.codigo_orden === 'ORD-2026-809').items[0].costo_unitario = 20;
    const { body } = await dashboardAsAdmin();
    expect(body.kpis.ganancia).toEqual({ valor: 25, anterior: 0, prendas_sin_costo: 4 });
  });

  it('cuenta una prenda disponible publicada hace más de 60 días', async () => {
    const product = db.products.find((item) => item.estado_stock === 'disponible');
    product.fecha_publicacion = '2026-09-01T00:00:00.000Z';
    const { body } = await dashboardAsAdmin();
    expect(body.kpis.prendas_antiguas.valor).toBe(1);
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
