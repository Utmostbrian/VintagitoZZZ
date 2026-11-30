import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { Product, Order, Style, Coleccion, GarmentType } from '@vintagitozzz/database';
import { startMemoryDb } from '@vintagitozzz/database/testing';
import app from '../src/app.js';

const CONCURRENT_BUYERS = 6;

let memoryDb;

beforeAll(async () => {
  memoryDb = await startMemoryDb();
});

afterAll(async () => {
  await memoryDb?.stop();
});

async function createPublishedProduct() {
  const suffix = new mongoose.Types.ObjectId().toString();
  const style = await Style.create({ nombre: 'Estilo concurrencia', slug: `estilo-concurrencia-${suffix}` });
  const collection = await Coleccion.create({ nombre: 'Colección concurrencia', estilo_id: style._id, slug: `coleccion-concurrencia-${suffix}` });
  const garmentType = await GarmentType.create({ nombre: 'Chaqueta', slug: `tipo-concurrencia-${suffix}` });
  return Product.create({
    titulo: 'Chaqueta única',
    sku: `VTZ-CONC-${suffix}`,
    slug: `chaqueta-unica-${suffix}`,
    estilo_id: style._id,
    coleccion_id: collection._id,
    tipo_id: garmentType._id,
    precio: 120,
    estado_stock: 'disponible',
    estado_publicacion: 'publicada',
    fecha_publicacion: new Date(),
  });
}

function reserve(productId, buyerIndex) {
  return request(app)
    .post('/api/pedidos')
    .set('Idempotency-Key', `reserva-concurrente-${productId}-${buyerIndex}`)
    .send({
      ids: [productId],
      nombre: `Comprador ${buyerIndex}`,
      telefono: `5917100${String(buyerIndex).padStart(4, '0')}`,
      consentimiento: { aceptado: true },
    });
}

describe('Reservas concurrentes de la misma prenda con claves distintas', () => {
  it('reserva para un solo comprador y responde 409 NO_DISPONIBLE al resto, nunca 500', async () => {
    const product = await createPublishedProduct();
    const productId = product._id.toString();

    const responses = await Promise.all(
      Array.from({ length: CONCURRENT_BUYERS }, (_, buyerIndex) => reserve(productId, buyerIndex)),
    );

    const statuses = responses.map((response) => response.status);
    expect(statuses.filter((status) => status === 201)).toHaveLength(1);
    const rejected = responses.filter((response) => response.status !== 201);
    expect(rejected.map((response) => response.status)).toEqual(Array(CONCURRENT_BUYERS - 1).fill(409));
    for (const response of rejected) {
      expect(response.body.error.codigo).toBe('NO_DISPONIBLE');
      expect(response.body.error.detalles).toEqual({ ids: [productId] });
    }
    expect(await Order.countDocuments({ 'items.product_id': product._id })).toBe(1);
  });

  it('reserva prendas distintas a la vez para todos, con códigos de orden consecutivos y sin saltos', async () => {
    const products = await Promise.all(Array.from({ length: CONCURRENT_BUYERS }, createPublishedProduct));

    const responses = await Promise.all(
      products.map((product, buyerIndex) => reserve(product._id.toString(), CONCURRENT_BUYERS + buyerIndex)),
    );

    expect(responses.map((response) => response.status)).toEqual(Array(CONCURRENT_BUYERS).fill(201));
    const sequences = responses
      .map((response) => Number(response.body.pedido.codigo_orden.split('-').at(-1)))
      .sort((left, right) => left - right);
    const first = sequences[0];
    expect(sequences).toEqual(Array.from({ length: CONCURRENT_BUYERS }, (_, offset) => first + offset));
  });
});
