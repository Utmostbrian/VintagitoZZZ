import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import catalog from '../../../seed/catalog.json' with { type: 'json' };
import { migrations, startMemoryDb } from './memoryDb';
import { INDEXES } from '../../migrations/20261123120000-crear-colecciones-e-indices';
import { EXPENSES_INDEX } from '../../migrations/20261123190000-indice-gastos-de-documentos';

let memory;
beforeAll(async () => {
  memory = await startMemoryDb();
});
afterAll(() => memory.stop());

const indexNames = async (name) => (await memory.db.collection(name).indexes()).map((index) => index.name).sort();

describe('migraciones (TRD v1.4 §8)', () => {
  it('crea todas las colecciones con sus índices', async () => {
    const collections = (await memory.db.listCollections().toArray()).map(({ name }) => name);
    expect(collections).toEqual(expect.arrayContaining(Object.keys(INDEXES)));
    const expected = { ...INDEXES, documents: [...INDEXES.documents, EXPENSES_INDEX] };
    for (const [name, indexes] of Object.entries(expected)) {
      expect(await indexNames(name)).toEqual(['_id_', ...indexes.map((index) => index.name)].sort());
    }
  });

  it('se pueden correr otra vez sin errores ni duplicados', async () => {
    for (const migration of migrations) await migration.up(memory.db);
    expect(await memory.db.collection('styles').countDocuments()).toBe(catalog.estilos.length);
    expect(await memory.db.collection('garment_types').countDocuments()).toBe(catalog.tipos.length);
  });

  it('cuelga cada colección de su estilo', async () => {
    const style = await memory.db.collection('styles').findOne({ slug: 'old-money' });
    const collection = await memory.db.collection('collections').findOne({ slug: 'old-money' });
    expect(collection.estilo_id).toEqual(style._id);
  });

  it('no deja que dos pedidos web repitan la Idempotency-Key, pero sí varias ventas importadas sin clave', async () => {
    const orders = memory.db.collection('orders');
    await orders.insertMany([
      { codigo_orden: 'IMP-1' },
      { codigo_orden: 'IMP-2' },
      { codigo_orden: 'WEB-1', idempotency_key: 'clave' },
    ]);
    await expect(orders.insertOne({ codigo_orden: 'WEB-2', idempotency_key: 'clave' })).rejects.toThrow(/duplicate key/);
  });
});
