import { PHONE_FORMAT_MESSAGE } from '@vintagitozzz/database/constants';
import { describe, expect, it } from 'vitest';
import { db } from '../db';

const API = 'http://localhost';
const availableIds = () => db.products.filter((product) => product.estado_stock === 'disponible').map((product) => product._id);

const postOrder = (body, key = crypto.randomUUID()) =>
  fetch(`${API}/api/pedidos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify(body),
  });

const validOrder = (ids) => ({ ids, nombre: 'Camila Prueba', telefono: '59170000001', consentimiento: { aceptado: true } });

describe('POST /api/pedidos (mock, TRD 4.1)', () => {
  it('reserva las prendas, calcula el total en el servidor y arma el enlace de WhatsApp', async () => {
    const [first, second] = availableIds();
    const response = await postOrder({ ...validOrder([first, second]), total: 1 });
    const body = await response.json();
    expect(response.status).toBe(201);
    const expectedTotal = db.products.filter((product) => [first, second].includes(product._id)).reduce((sum, product) => sum + product.precio, 0);
    expect(body.pedido.total).toBe(expectedTotal);
    expect(body.whatsapp_url).toMatch(/^https:\/\/wa\.me\/\d+\?text=/);
    expect(decodeURIComponent(body.whatsapp_url)).not.toContain('59170000001');
    expect(db.products.find((product) => product._id === first).estado_stock).toBe('reservada');
  });

  it('devuelve 200 con el mismo pedido si la Idempotency-Key ya se usó (CP-05)', async () => {
    const [id] = availableIds();
    const first = await (await postOrder(validOrder([id]), 'clave-fija')).json();
    const repeated = await postOrder(validOrder([id]), 'clave-fija');
    expect(repeated.status).toBe(200);
    expect((await repeated.json()).pedido.codigo_orden).toBe(first.pedido.codigo_orden);
  });

  it('responde 409 con la prenda perdida y no reserva las demás (CP-03)', async () => {
    const [taken, free] = availableIds();
    await postOrder(validOrder([taken]));
    const response = await postOrder(validOrder([taken, free]));
    expect(response.status).toBe(409);
    expect((await response.json()).error.detalles.ids).toEqual([taken]);
    expect(db.products.find((product) => product._id === free).estado_stock).toBe('disponible');
  });

  it('responde 422 sin consentimiento (RNF-07)', async () => {
    const [id] = availableIds();
    const response = await postOrder({ ...validOrder([id]), consentimiento: { aceptado: false } });
    expect(response.status).toBe(422);
  });

  it('dos formatos del mismo teléfono son el mismo cliente, guardado solo con dígitos (TRD §3)', async () => {
    const [first, second] = availableIds();
    const customersBefore = db.customers.length;
    const responses = await Promise.all([
      postOrder({ ...validOrder([first]), telefono: '+591 7123 4567' }),
      postOrder({ ...validOrder([second]), telefono: '59171234567' }),
    ]);
    expect(responses.map((response) => response.status)).toEqual([201, 201]);
    const matching = db.customers.filter((customer) => customer.telefono.includes('7123'));
    expect(matching.map((customer) => customer.telefono)).toEqual(['59171234567']);
    expect(db.customers.length).toBe(customersBefore + 1);
  });

  it('responde 422 con el mismo mensaje de la API si el teléfono no es internacional', async () => {
    const [id] = availableIds();
    const response = await postOrder({ ...validOrder([id]), telefono: '7000-12' });
    expect(response.status).toBe(422);
    expect((await response.json()).error.mensaje).toBe(PHONE_FORMAT_MESSAGE);
  });
});
