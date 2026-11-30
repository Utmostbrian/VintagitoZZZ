import { EVENT_TYPES, PHONE_FORMAT_MESSAGE } from '@vintagitozzz/database';
import { describe, expect, it } from 'vitest';
import { crearPedidoSchema } from '../src/schemas/pedidoSchemas.js';
import { eventoSchema } from '../src/schemas/eventoSchemas.js';

const VALID_ID = '0123456789abcdef01234567';
const VALID_PHONE = '59170000000';

const firstMessage = (schema, input) => schema.safeParse(input).error.issues[0].message;

describe('esquemas de dominio', () => {
  it('acepta los eventos que envía el frontend y conserva solo los campos del modelo', () => {
    const result = eventoSchema.safeParse({ tipo: 'view_item', product_id: VALID_ID, precio: 80 });
    expect(result.data).toEqual({ tipo: 'view_item', product_id: VALID_ID });
  });

  it('usa los tipos de evento de la capa de datos', () => {
    expect(firstMessage(eventoSchema, { tipo: 'page_view' })).toBe(`El tipo debe ser uno de: ${EVENT_TYPES.join(', ')}`);
  });

  it('pide el nombre del pedido con su mensaje y no acepta solo espacios', () => {
    const order = { ids: [VALID_ID], telefono: VALID_PHONE, consentimiento: { aceptado: true } };
    expect(firstMessage(crearPedidoSchema, order)).toBe('El nombre es obligatorio');
    expect(firstMessage(crearPedidoSchema, { ...order, nombre: '   ' })).toBe('El nombre es obligatorio');
  });

  it.each([{ aceptado: false }, true, undefined])('exige el consentimiento explícito { aceptado: true } (%o)', (consentimiento) => {
    const order = { ids: [VALID_ID], nombre: 'Ana', telefono: VALID_PHONE, consentimiento };
    expect(firstMessage(crearPedidoSchema, order)).toBe('Debe aceptar el consentimiento de datos');
  });

  it('guarda el teléfono del pedido solo con dígitos, escriba como escriba el cliente', () => {
    const order = { ids: [VALID_ID], nombre: 'Ana', telefono: '+591 (7000) 00-00', consentimiento: { aceptado: true } };
    expect(crearPedidoSchema.parse(order).telefono).toBe(VALID_PHONE);
  });

  it.each(['12', '+591 7000 abcd', '1234567890123456'])('rechaza un teléfono que no es internacional (%o)', (telefono) => {
    const order = { ids: [VALID_ID], nombre: 'Ana', telefono, consentimiento: { aceptado: true } };
    expect(firstMessage(crearPedidoSchema, order)).toBe(PHONE_FORMAT_MESSAGE);
  });
});
