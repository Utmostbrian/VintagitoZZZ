import { test, describe } from 'node:test';
import assert from 'node:assert';
import { WhatsAppClient } from '../../src/integrations/whatsapp/whatsappClient.js';

describe('Pruebas unitarias de WhatsAppClient (TRD 4.3)', () => {
  test('construir enlace de WhatsApp con formato correcto y codificación segura', () => {
    const orden = {
      codigoOrden: 'ORD-2026-881',
      nombreCliente: 'Camila',
      items: [
        { titulo: 'Chaqueta denim', talla: 'M', precio_unitario: 120 },
        { titulo: 'Polera gráfica', talla: 'L', precio_unitario: 80 }
      ],
      total: 200
    };

    const { enlace, mensaje } = WhatsAppClient.generarEnlacePedido(orden);

    assert.strictEqual(
      mensaje,
      'Hola, soy Camila. Pedido ORD-2026-881: Chaqueta denim (M), Polera gráfica (L). Total: 200.'
    );

    assert.ok(enlace.startsWith('https://wa.me/'));
    assert.ok(enlace.includes(encodeURIComponent('ORD-2026-881')));
    assert.ok(!enlace.includes('undefined'));
    assert.ok(!enlace.includes('null'));
  });
});
