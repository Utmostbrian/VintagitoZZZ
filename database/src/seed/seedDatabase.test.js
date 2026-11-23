import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import catalog from '../../../seed/catalog.json' with { type: 'json' };
import orders from '../../../seed/orders.dev.json' with { type: 'json' };
import { Counter } from '../models/counter';
import { Order } from '../models/order';
import { Product } from '../models/product';
import { SiteContent } from '../models/siteContent';
import { User } from '../models/user';
import { startMemoryDb } from '../test/memoryDb';
import { seedDatabase } from './seedDatabase';

let memory;
beforeAll(async () => {
  process.env.SEED_USER_PASSWORD = 'clave-de-prueba-larga';
  memory = await startMemoryDb();
  await seedDatabase();
});
afterAll(() => memory.stop());

describe('seedDatabase', () => {
  it('carga prendas, pedidos, landing y usuarios de seed/', async () => {
    expect(await Product.countDocuments()).toBe(catalog.productos.length);
    expect(await Order.countDocuments()).toBe(orders.pedidos.length);
    expect(await SiteContent.exists({ bloque: 'marcas' })).toBeTruthy();
    expect(await User.countDocuments()).toBe(2);
  });

  it('es idempotente: una segunda carga no duplica nada', async () => {
    await seedDatabase();
    expect(await Product.countDocuments()).toBe(catalog.productos.length);
    expect(await Order.countDocuments()).toBe(orders.pedidos.length);
  });

  it('marca vendidas las prendas de pedidos pagados o entregados', async () => {
    const delivered = orders.pedidos.find((order) => order.estado_flujo === 'entregado');
    const sold = await Product.findOne({ sku: delivered.items[0].sku });
    expect(sold.estado_stock).toBe('vendida');
    expect(sold.fecha_venta).toEqual(new Date(delivered.fecha_pago));
  });

  it('continúa la serie de códigos después del último pedido cargado', async () => {
    const last = Math.max(...orders.pedidos.map(({ codigo_orden: code }) => Number(code.split('-')[2])));
    expect(await Counter.next('orden-2026')).toBe(last + 1);
  });
});
