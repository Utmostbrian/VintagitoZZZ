import { beforeEach, describe, expect, it } from 'vitest';
import { ROLES } from '@/context/AuthContext';
import { env } from '@/lib/env';
import { askAssistant } from '@/services/adminService';
import { login, logout } from '@/services/authService';
import { db } from '../../db';
import { effectiveStock } from '../../http';

const CATALOG_SIZE = 11;
const signInAs = (role) => login({ email: db.users.find((user) => user.rol === role).email, password: env.mockAdminPassword });

describe('POST /api/admin/asistente (mock, TRD v1.4 4.4, RF-24)', () => {
  beforeEach(() => signInAs(ROLES.admin));

  it.each([
    ['¿Cómo está el stock de la tienda?', 'inventario_estado'],
    ['¿Cuánto vendí?', 'ventas_periodo'],
    ['¿Cuál fue mi ganancia?', 'ganancia_periodo'],
    ['¿Qué prendas llevan mucho tiempo sin venderse?', 'inventario_antiguedad'],
    ['¿Cuáles son los estilos más vendidos?', 'mas_vendidos'],
    ['¿Cuál es el sell-through por estilo?', 'sell_through'],
    ['¿Cuántos días tarda en venderse una prenda?', 'dias_hasta_venta'],
    ['¿Cuántos clientes tengo por segmento?', 'clientes_segmento'],
    ['¿Cuántos pedidos están pendientes?', 'pedidos_estado'],
    ['Dame un resumen de los KPI', 'kpi_resumen'],
    ['¿Qué demanda esperas para las próximas semanas?', 'prediccion_demanda'],
  ])('«%s» usa la consulta %s del catálogo cerrado', async (question, query) => {
    const answer = await askAssistant(question);
    expect(answer.consulta).toBe(query);
    expect(answer.texto).toBeTruthy();
    expect(answer.periodo).toHaveProperty('hasta');
  });

  it('el inventario coincide con el estado real de las prendas publicadas', async () => {
    const answer = await askAssistant('¿Cómo está el stock de la tienda?');
    const published = db.products.filter((product) => product.estado_publicacion === 'publicada');
    const count = (state) => published.filter((product) => effectiveStock(product) === state).length;
    expect(answer.tabla.filas).toEqual([
      ['Disponibles', count('disponible')],
      ['Reservadas', count('reservada')],
      ['Vendidas', count('vendida')],
    ]);
  });

  it('las ventas suman los pedidos pagados y entregados del periodo', async () => {
    const answer = await askAssistant('¿Cuánto vendí?');
    const sold = db.orders.filter((order) => ['pagado', 'entregado'].includes(order.estado_flujo));
    const amount = sold.reduce((sum, order) => sum + order.total, 0);
    const garments = sold.reduce((sum, order) => sum + order.items.length, 0);
    expect(answer.tabla.columnas.map((column) => column.formato)).toEqual(['numero', 'moneda']);
    expect(answer.tabla.filas).toEqual([[garments, amount]]);
    expect(answer.periodo.desde).toBe(db.orders.map((order) => order.createdAt).sort()[0].slice(0, 10));
  });

  it('escribe los montos como el Core API, con el formato «10bs» (.env.test usa BOB y es-BO)', async () => {
    const answer = await askAssistant('¿Cuánto vendí?');
    expect(answer.texto).toMatch(/Monto: [\d.]+(,\d{2})?bs\./);
    expect(answer.texto).not.toContain('Bs');
  });

  it('los clientes por segmento devuelven solo conteos, sin nombres ni teléfonos (RNF-07)', async () => {
    const answer = await askAssistant('¿Cuántos clientes tengo por segmento?');
    const serialized = JSON.stringify(answer);
    db.customers.forEach((customer) => {
      expect(serialized).not.toContain(customer.nombre);
      expect(serialized).not.toContain(customer.telefono);
    });
    expect(answer.tabla.filas.reduce((sum, [, total]) => sum + total, 0)).toBe(db.customers.length);
  });

  it('ante una pregunta fuera del catálogo responde 200 con la lista de consultas', async () => {
    const answer = await askAssistant('¿Qué clima hará mañana?');
    expect(answer.consulta).toBeNull();
    expect(answer.tabla).toBeNull();
    expect(answer.consultas_disponibles).toHaveLength(CATALOG_SIZE);
  });

  it('no entrega datos personales de clientes y sugiere las consultas disponibles', async () => {
    const [customer] = db.customers;
    const answer = await askAssistant(`Dame el teléfono de ${customer.nombre}`);
    expect(answer.consulta).toBeNull();
    expect(JSON.stringify(answer)).not.toContain(customer.telefono);
    expect(answer.consultas_disponibles).toHaveLength(CATALOG_SIZE);
  });

  it('rechaza un mensaje vacío con 422', async () => {
    await expect(askAssistant('   ')).rejects.toMatchObject({ status: 422 });
  });

  it('exige sesión de administrador', async () => {
    await logout();
    await expect(askAssistant('¿Cuánto vendí?')).rejects.toMatchObject({ status: 401 });
    await signInAs(ROLES.curator);
    await expect(askAssistant('¿Cuánto vendí?')).rejects.toMatchObject({ status: 403 });
  });
});
