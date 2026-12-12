import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import catalog from '../../../seed/catalog.json' with { type: 'json' };
import costs from '../../../seed/costs.dev.json' with { type: 'json' };
import orders from '../../../seed/orders.dev.json' with { type: 'json' };
import site from '../../../seed/site.json' with { type: 'json' };
import { MERCHANT_POLICIES_BLOCK } from '../lib/constants';
import { PASSWORD_POLICY_MESSAGE } from '../lib/passwordPolicy';
import { Counter } from '../models/counter';
import { Order } from '../models/order';
import { Product } from '../models/product';
import { SiteContent } from '../models/siteContent';
import { SocialLink } from '../models/social';
import { User } from '../models/user';
import { startMemoryDb } from '../test/memoryDb';
import { seedDatabase } from './seedDatabase';

const SYNTHETIC_PASSWORD = `Seed-${randomUUID()}`;

let memory;
beforeAll(async () => {
  process.env.SEED_USER_PASSWORD = SYNTHETIC_PASSWORD;
  memory = await startMemoryDb();
  await seedDatabase();
});
afterAll(() => memory.stop());

describe('seedDatabase', () => {
  it('carga prendas, pedidos, landing y usuarios de seed/', async () => {
    expect(await Product.countDocuments()).toBe(catalog.productos.length);
    expect(await Order.countDocuments()).toBe(orders.pedidos.length);
    expect(await SiteContent.exists({ bloque: 'marcas' })).toBeTruthy();
    expect(await SiteContent.exists({ bloque: MERCHANT_POLICIES_BLOCK, 'envio.pais': { $ne: null }, 'devoluciones.categoria': { $ne: null } }))
      .toBeTruthy();
    expect(await User.countDocuments()).toBe(2);
  });

  it('es idempotente: una segunda carga no duplica nada', async () => {
    await seedDatabase();
    expect(await Product.countDocuments()).toBe(catalog.productos.length);
    expect(await Order.countDocuments()).toBe(orders.pedidos.length);
  });

  it('usa las fotos de los wireframes con public_id propio, sin tomar la foto de una prenda', async () => {
    const about = await SiteContent.findOne({ bloque: 'nosotros' }).lean();
    expect(about.secciones.map((section) => section.imagenes.map((image) => image.cloudinary_public_id))).toEqual([
      ['site/about-what-we-do-left', 'site/about-what-we-do-center', 'site/about-what-we-do-right'],
      ['site/about-our-vision-left', 'site/about-our-vision-center', 'site/about-our-vision-right'],
    ]);
    const categories = await SiteContent.findOne({ bloque: 'categorias_portada' }).lean();
    expect(categories.items.find((card) => card.tipo === 'chompas').cloudinary_public_id).toBe('site/home-category-sweaters');
    const covers = await SiteContent.findOne({ bloque: 'colecciones_portada' }).lean();
    expect(covers.items.find((card) => card.estilo === 'deportivos').cloudinary_public_id).toBe('site/home-collection-sports');
  });

  // Pedido del usuario (03/12/2026, cambio 45; Y2K fuera desde el cambio 49): cada estilo activo tiene su tarjeta en la portada.
  it('trae una tarjeta visible de portada por cada estilo activo del catálogo, dentro del límite de la portada', async () => {
    const covers = await SiteContent.findOne({ bloque: 'colecciones_portada' }).lean();
    const visibleStyles = covers.items.filter((card) => card.visible).map((card) => card.estilo);
    const activeStyles = catalog.estilos.filter((style) => style.activo !== false).map((style) => style.slug);
    expect(activeStyles).not.toContain('y2k');
    expect(visibleStyles.toSorted()).toEqual(activeStyles.toSorted());
    expect(covers.items.length).toBeLessThanOrEqual(site.limites_portada.colecciones);
  });

  it('da a cada perfil social la captura de «01 · Home — MÓVIL» con public_id propio y texto alternativo', async () => {
    const profiles = await SocialLink.find().sort({ orden: 1 }).lean();
    expect(profiles.map(({ plataforma, captura }) => [plataforma, captura?.cloudinary_public_id])).toEqual([
      ['instagram', 'site/social-instagram-profile'],
      ['tiktok', 'site/social-tiktok-profile'],
    ]);
    for (const { captura } of profiles) expect(captura.texto_alternativo).toMatch(/\S/);
  });

  it('marca vendidas las prendas de pedidos pagados o entregados', async () => {
    const delivered = orders.pedidos.find((order) => order.estado_flujo === 'entregado');
    const sold = await Product.findOne({ sku: delivered.items[0].sku });
    expect(sold.estado_stock).toBe('vendida');
    expect(sold.fecha_venta).toEqual(new Date(delivered.fecha_pago));
  });

  it('carga el precio de compra sintético por SKU y cada item del pedido lo congela; sin costo queda null (TRD §5)', async () => {
    const [withCost, withoutCost] = [
      catalog.productos.find(({ sku }) => sku in costs.costos),
      catalog.productos.find(({ sku }) => !(sku in costs.costos)),
    ];
    expect((await Product.findOne({ sku: withCost.sku }).select('+costo')).costo).toBe(costs.costos[withCost.sku]);
    expect((await Product.findOne({ sku: withoutCost.sku }).select('+costo')).costo).toBeNull();

    const { items } = await Order.findOne({ codigo_orden: orders.pedidos[0].codigo_orden }).lean();
    expect(items[0].costo_unitario).toBe(costs.costos[items[0].sku] ?? null);
  });

  it('continúa la serie de códigos después del último pedido cargado', async () => {
    const last = Math.max(...orders.pedidos.map(({ codigo_orden: code }) => Number(code.split('-')[2])));
    expect(await Counter.next('orden-2026')).toBe(last + 1);
  });

  it('rechaza una clave de seed que no cumple la política de contraseña', async () => {
    process.env.SEED_USER_PASSWORD = SYNTHETIC_PASSWORD.toLowerCase();
    try {
      await expect(seedDatabase()).rejects.toThrow(`SEED_USER_PASSWORD: ${PASSWORD_POLICY_MESSAGE}`);
    } finally {
      process.env.SEED_USER_PASSWORD = SYNTHETIC_PASSWORD;
    }
  });
});
