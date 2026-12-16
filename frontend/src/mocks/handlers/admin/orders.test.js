// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';
import { env } from '@/lib/env';
import { db } from '../../db';

const API = 'http://localhost';
const call = (path, { method = 'GET', body } = {}) =>
  fetch(`${API}${path}`, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body && JSON.stringify(body) });
const signIn = (email) => call('/api/auth/login', { method: 'POST', body: { email, password: env.mockAdminPassword } });
const changeState = (code, estado) => call(`/api/admin/pedidos/${code}`, { method: 'PATCH', body: { estado } });
const orderIn = (state) => db.orders.find((order) => order.estado_flujo === state && order.items.length > 1)
  ?? db.orders.find((order) => order.estado_flujo === state);
const productsOf = (order) => order.items.map((item) => db.products.find((product) => product._id === item.product_id));

// test/setup.js limpia localStorage, que el entorno node no trae sin --localstorage-file.
vi.stubGlobal('localStorage', { clear: () => {} });
afterEach(() => call('/api/auth/logout', { method: 'POST' }));

describe('PATCH /api/admin/pedidos/:codigo (mock, como PedidoService.cambiarEstado)', () => {
  it('es solo del admin: el curador recibe 403 y el pedido no cambia', async () => {
    const order = orderIn('pendiente');
    await signIn('curador@vintagitozzz.test');
    expect((await changeState(order.codigo_orden, 'confirmado')).status).toBe(403);
    expect(order.estado_flujo).toBe('pendiente');
  });

  it('pasar a pagado vende todas las prendas del pedido y suelta su reserva', async () => {
    const order = orderIn('confirmado');
    await signIn('admin@vintagitozzz.test');
    expect((await changeState(order.codigo_orden, 'pagado')).status).toBe(200);
    productsOf(order).forEach((product) => expect(product).toMatchObject({ estado_stock: 'vendida', reservado_orden: null }));
  });

  it('una transición fuera del diagrama responde 409 TRANSICION_INVALIDA', async () => {
    const order = orderIn('pendiente');
    await signIn('admin@vintagitozzz.test');
    const response = await changeState(order.codigo_orden, 'pagado');
    expect(response.status).toBe(409);
    expect((await response.json()).error.codigo).toBe('TRANSICION_INVALIDA');
  });

  it('si una prenda ya no está reservada por el pedido, confirmar responde 409 CONFLICTO_INVENTARIO', async () => {
    const order = orderIn('pendiente');
    productsOf(order)[0].reservado_orden = null;
    await signIn('admin@vintagitozzz.test');
    const response = await changeState(order.codigo_orden, 'confirmado');
    expect(response.status).toBe(409);
    expect((await response.json()).error.codigo).toBe('CONFLICTO_INVENTARIO');
    expect(order.estado_flujo).toBe('pendiente');
  });
});
