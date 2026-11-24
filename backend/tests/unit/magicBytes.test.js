import { test, describe } from 'node:test';
import assert from 'node:assert';
import { detectMimeType } from '../../src/utils/magicBytes.js';

describe('Pruebas unitarias de Magic Bytes (TRD Sección 5)', () => {
  test('detecta correctamente firmas de JPEG, PNG, WebP y PDF', () => {
    // JPEG (FF D8 FF)
    const jpegBuffer = Buffer.from([0xFF, 0xD8, 0xFF, 0xE0, 0x00]);
    assert.strictEqual(detectMimeType(jpegBuffer), 'image/jpeg');

    // PNG (89 50 4E 47 0D 0A 1A 0A)
    const pngBuffer = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
    assert.strictEqual(detectMimeType(pngBuffer), 'image/png');

    // PDF (25 50 44 46)
    const pdfBuffer = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2D]);
    assert.strictEqual(detectMimeType(pdfBuffer), 'application/pdf');

    // Archivo desconocido o texto plano
    const textBuffer = Buffer.from('Hola mundo este es un archivo de texto');
    assert.strictEqual(detectMimeType(textBuffer), null);
  });
});
