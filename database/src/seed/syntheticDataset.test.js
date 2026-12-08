import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ORDER_STATES } from '../lib/constants';
import { verifyPassword } from '../lib/passwords';
import { Customer } from '../models/customer';
import { Order } from '../models/order';
import { Product } from '../models/product';
import { Coleccion, GarmentType, Style } from '../models/taxonomy';
import { User } from '../models/user';
import { startMemoryDb } from '../test/memoryDb';
import { seedDatabase } from './seedDatabase';
import { removeSyntheticData, seedSyntheticDataset } from './syntheticDataset';

const FIXTURE_DIR = fileURLToPath(new URL('../test/fixtures/sintetico', import.meta.url));
const SEED_PASSWORD = `Seed-${randomUUID()}`;
const SYNTHETIC_MODELS = [Product, Order, Customer, User, Style, Coleccion, GarmentType];

// `sintetico` no es un campo de los modelos: con strictQuery Mongoose lo quitaría del filtro, así que
// se consulta la colección nativa.
const SYNTHETIC = { sintetico: true };
const findSynthetic = (Model, filter = {}) => Model.collection.find({ ...filter, ...SYNTHETIC }).toArray();
const countSyntheticOf = (Model, filter = {}) => Model.collection.countDocuments({ ...filter, ...SYNTHETIC });
const countAll = () => Promise.all(SYNTHETIC_MODELS.map((Model) => Model.countDocuments()));
const countSynthetic = () => Promise.all(SYNTHETIC_MODELS.map((Model) => countSyntheticOf(Model)));

let memory;
let countsBeforeSynthetic;
beforeAll(async () => {
  process.env.SEED_USER_PASSWORD = SEED_PASSWORD;
  memory = await startMemoryDb();
  await seedDatabase();
  countsBeforeSynthetic = await countAll();
  await seedSyntheticDataset(FIXTURE_DIR);
});
afterAll(() => memory.stop());

describe('seedSyntheticDataset', () => {
  it('carga prendas, pedidos, clientes y usuarios del dataset marcados como sintéticos', async () => {
    expect(await countSyntheticOf(Product)).toBe(15);
    expect(await countSyntheticOf(Order)).toBe(12);
    expect(await countSyntheticOf(Customer)).toBe(12);
    expect(await countSyntheticOf(User)).toBe(2);
  });

  it('es idempotente: dos corridas dejan los mismos conteos', async () => {
    const before = await countAll();
    await seedSyntheticDataset(FIXTURE_DIR);
    expect(await countAll()).toEqual(before);
  });

  it('deja cada documento válido para su modelo Mongoose', async () => {
    for (const Model of [Product, Order, Customer]) {
      const docs = await findSynthetic(Model);
      for (const doc of docs) await expect(Model.hydrate(doc).validate()).resolves.toBeUndefined();
    }
  });

  it('lleva los estados v1.1 del dataset a los del repo', async () => {
    const orders = await findSynthetic(Order);
    const states = new Set(orders.map((order) => order.estado_flujo));
    expect([...states].sort()).toEqual(['cancelado', 'entregado', 'pagado', 'pendiente']);
    for (const order of orders) {
      const history = order.historial_estados.map(({ estado }) => estado);
      expect(history.every((state) => ORDER_STATES.includes(state))).toBe(true);
      expect(history.some((state, index) => state === history[index - 1])).toBe(false);
      expect(Boolean(order.fecha_pago)).toBe(['pagado', 'entregado'].includes(order.estado_flujo));
    }
  });

  it('separa los SKU sintéticos de los del catálogo y copia el estilo de la colección (D-04)', async () => {
    const products = await findSynthetic(Product);
    const collections = new Map((await Coleccion.find({}).lean()).map((collection) => [String(collection._id), collection]));
    for (const product of products) {
      expect(product.sku).toMatch(/^SIN-VTZ-\d{4}$/);
      expect(String(collections.get(String(product.coleccion_id)).estilo_id)).toBe(String(product.estilo_id));
    }
    expect(await countSyntheticOf(Product, { estado_stock: 'vendida' })).toBeGreaterThan(0);
  });

  it('enlaza los pedidos con sus prendas y clientes cargados', async () => {
    const orders = await findSynthetic(Order);
    for (const order of orders) {
      expect(await Customer.exists({ _id: order.cliente_id })).toBeTruthy();
      for (const item of order.items) expect((await Product.findById(item.product_id).lean()).sku).toBe(item.sku);
    }
  });

  it('no publica estilos ni colecciones nuevas en el menú de la tienda', async () => {
    expect(await countSyntheticOf(Style, { activo: true })).toBe(0);
    expect(await countSyntheticOf(Coleccion, { activa: true })).toBe(0);
  });

  it('guarda la contraseña de los usuarios del panel con argon2id desde SEED_USER_PASSWORD', async () => {
    const staff = await findSynthetic(User);
    for (const user of staff) {
      expect(user.password_hash).toMatch(/^\$argon2id\$/);
      expect(await verifyPassword(user.password_hash, SEED_PASSWORD)).toBe(true);
    }
  });
});

describe('protección de la base destino', () => {
  const PROD_DB = 'vintagitozzz_prod';

  /** Simula que la conexión apunta a otra base sin abrir una conexión real. */
  async function onDatabase(dbName, check) {
    const { connection } = mongoose;
    const original = connection.name;
    connection.name = dbName;
    try {
      await check();
    } finally {
      connection.name = original;
    }
  }

  afterEach(() => vi.unstubAllEnvs());

  it('se niega a cargar con NODE_ENV=production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    await expect(seedSyntheticDataset(FIXTURE_DIR)).rejects.toThrow(/bloqueada/);
  });

  it('se niega a cargar en una base que no es dev ni staging', async () => {
    await onDatabase(PROD_DB, async () => {
      await expect(seedSyntheticDataset(FIXTURE_DIR)).rejects.toThrow(/bloqueada/);
      await expect(removeSyntheticData()).rejects.toThrow(/bloqueada/);
    });
  });

  it('se niega en producción aunque ALLOW_PRODUCTION_DB coincida con la base', async () => {
    vi.stubEnv('ALLOW_PRODUCTION_DB', PROD_DB);
    await onDatabase(PROD_DB, async () => {
      await expect(seedSyntheticDataset(FIXTURE_DIR)).rejects.toThrow(/sintéticos nunca/);
      await expect(removeSyntheticData()).rejects.toThrow(/sintéticos nunca/);
    });
  });
});

describe('removeSyntheticData', () => {
  it('borra solo lo sintético y deja el seed del catálogo como estaba', async () => {
    await removeSyntheticData();
    expect(await countSynthetic()).toEqual(SYNTHETIC_MODELS.map(() => 0));
    expect(await countAll()).toEqual(countsBeforeSynthetic);
  });
});
