import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startMemoryDb } from '../test/memoryDb';
import { checkQueryPlans } from './queryPlans';

// 2.000 prendas: el volumen de la prueba de rendimiento del catálogo (TRD v1.4 §7).
const PRODUCT_COUNT = 2000;
const SIZES = ['S', 'M', 'L', 'XL'];
const STOCK = ['disponible', 'reservada', 'vendida'];

let memory;
let ids;
beforeAll(async () => {
  memory = await startMemoryDb();
  const [styles, collections, types] = await Promise.all(
    ['styles', 'collections', 'garment_types'].map((name) => memory.db.collection(name).find().toArray()),
  );
  const now = Date.now();
  await memory.db.collection('products').insertMany(
    Array.from({ length: PRODUCT_COUNT }, (_, index) => {
      const collection = collections[index % collections.length];
      return {
        sku: `VTZ-${String(index).padStart(5, '0')}`,
        slug: `prenda-${index}`,
        titulo: `Prenda ${index}`,
        estilo_id: collection.estilo_id,
        coleccion_id: collection._id,
        tipo_id: types[index % types.length]._id,
        talla_etiqueta: SIZES[index % SIZES.length],
        precio: 20 + (index % 150),
        estado_stock: STOCK[index % STOCK.length],
        estado_publicacion: index % 10 ? 'publicada' : 'programada',
        fecha_publicacion: new Date(now - index * 3_600_000),
        publicar_en: index % 10 ? null : new Date(now + index * 60_000),
        reservado_hasta: index % 3 === 1 ? new Date(now - 60_000) : null,
        destacado: index % 50 ? null : { desde: null, hasta: null, orden: index },
      };
    }),
  );
  // Mitad gastos con monto y mitad documentos sin monto, como el seed de Finanzas.
  await memory.db.collection('documents').insertMany(
    Array.from({ length: 200 }, (_, index) => ({
      tipo: index % 2 ? 'recibo_compra' : 'comprobante_pago',
      fecha_documento: new Date(now - index * 86_400_000),
      monto: index % 2 ? 10 + index : null,
    })),
  );
  ids = { styleId: styles[0]._id, collectionId: collections[0]._id, typeId: types[0]._id };
});
afterAll(() => memory.stop());

describe('índices del catálogo, los jobs y el panel', () => {
  it('resuelve cada consulta de referencia sin COLLSCAN ni SORT en memoria', async () => {
    const results = await checkQueryPlans(memory.db, ids);
    expect(results.filter(({ ok }) => !ok)).toEqual([]);
  });
});
