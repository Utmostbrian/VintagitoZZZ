import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import catalog from '../../../seed/catalog.json' with { type: 'json' };
import { Customer } from '../models/customer';
import { Order } from '../models/order';
import { Product } from '../models/product';
import { SiteContent } from '../models/siteContent';
import { Style } from '../models/taxonomy';
import { User } from '../models/user';
import { startMemoryDb } from '../test/memoryDb';
import { seedCatalog, seedFor } from './seedDatabase';

let memory;
beforeAll(async () => {
  delete process.env.SEED_USER_PASSWORD;
  memory = await startMemoryDb();
  await seedCatalog();
});
afterAll(() => memory.stop());

describe('seedCatalog (producción)', () => {
  it('carga el catálogo real y el contenido del sitio', async () => {
    expect(await Product.countDocuments()).toBe(catalog.productos.length);
    expect(await SiteContent.exists({ bloque: 'marcas' })).toBeTruthy();
  });

  it('no carga usuarios, pedidos ni clientes sintéticos', async () => {
    expect(await User.countDocuments()).toBe(0);
    expect(await Order.countDocuments()).toBe(0);
    expect(await Customer.countDocuments()).toBe(0);
  });

  it('deja el precio de compra vacío y todas las prendas con su estado del catálogo', async () => {
    expect(await Product.countDocuments({ costo: { $ne: null } })).toBe(0);
    expect(await Product.countDocuments({ estado_stock: { $in: ['vendida', 'reservada'] } })).toBe(
      catalog.productos.filter((product) => product.estado_stock !== 'disponible').length,
    );
  });

  // Pedido del usuario (08/12/2026, cambio 47): Y2K llena su cuadrícula con prendas que estaban en otros estilos.
  it('deja en Y2K las 10 prendas que catalog.json marca como y2k', async () => {
    const y2kSkus = catalog.productos.filter((product) => product.estilo === 'y2k').map((product) => product.sku);
    const y2k = await Style.findOne({ slug: 'y2k' }).lean();
    const stored = await Product.find({ estilo_id: y2k._id }, { sku: 1 }).lean();
    expect(y2kSkus).toHaveLength(10);
    expect(stored.map((product) => product.sku).sort()).toEqual(y2kSkus.sort());
  });

  it('es idempotente', async () => {
    await seedCatalog();
    expect(await Product.countDocuments()).toBe(catalog.productos.length);
  });
});

describe('seedFor (lo que carga db:seed)', () => {
  it('en una base de producción carga solo el catálogo, sin usuarios ni pedidos', async () => {
    await seedFor('vintagitozzz_prod');
    expect(await User.countDocuments()).toBe(0);
    expect(await Order.countDocuments()).toBe(0);
    expect(await Product.countDocuments({ costo: { $ne: null } })).toBe(0);
  });
});
