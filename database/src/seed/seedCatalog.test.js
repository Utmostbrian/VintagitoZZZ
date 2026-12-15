import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import catalog from '../../../seed/catalog.json' with { type: 'json' };
import { Customer } from '../models/customer';
import { Order } from '../models/order';
import { Product } from '../models/product';
import { SiteContent } from '../models/siteContent';
import { Coleccion, Style } from '../models/taxonomy';
import { PREVIOUS_COLLECTION_BY_SKU } from '../../migrations/20261208120000-prendas-en-coleccion-y2k';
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

  // Pedido del usuario (12/12/2026, cambio 50): Y2K sale del sitio público; sus prendas originales quedan en el estilo inactivo.
  it('siembra Y2K inactivo y devuelve a su estilo las 8 prendas que el cambio 47 había llevado a Y2K', async () => {
    const y2k = await Style.findOne({ slug: 'y2k' }).lean();
    expect(y2k.activo).toBe(false);
    expect((await Coleccion.findOne({ slug: 'y2k' }).lean()).activa).toBe(false);
    for (const [sku, slug] of Object.entries(PREVIOUS_COLLECTION_BY_SKU)) {
      const { coleccion_id } = await Product.findOne({ sku }).populate('coleccion_id', 'slug').lean();
      expect([sku, coleccion_id.slug]).toEqual([sku, slug]);
    }
    const y2kSkus = catalog.productos.filter((product) => product.estilo === 'y2k').map((product) => product.sku);
    const stored = await Product.find({ estilo_id: y2k._id }, { sku: 1 }).lean();
    expect(stored.map((product) => product.sku).sort()).toEqual(y2kSkus.sort());
    expect(y2kSkus.some((sku) => sku in PREVIOUS_COLLECTION_BY_SKU)).toBe(false);
  });

  it('cada colección lista solo SKU del catálogo, sin repetir, y la base los guarda tal cual (cambio 55)', async () => {
    const skus = new Set(catalog.productos.map(({ sku }) => sku));
    for (const { slug, prendas = [] } of catalog.estilos.flatMap((style) => style.colecciones)) {
      expect(prendas.filter((sku) => !skus.has(sku))).toEqual([]);
      expect(new Set(prendas).size).toBe(prendas.length);
      expect((await Coleccion.findOne({ slug }).lean()).prendas).toEqual(prendas);
    }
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
