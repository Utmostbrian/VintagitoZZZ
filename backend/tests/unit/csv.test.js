import { test, describe } from 'node:test';
import assert from 'node:assert';
import { generateCsv, parseCsv } from '../../src/utils/csv.js';

describe('Pruebas unitarias de CSV (TRD RF-21, RF-22)', () => {
  test('generateCsv genera archivo con BOM UTF-8 y delimitadores correctos', () => {
    const headers = [
      { key: 'periodo', label: 'Periodo' },
      { key: 'total', label: 'Total (Bs)' }
    ];
    const rows = [
      { periodo: '2026-11-23', total: 200 },
      { periodo: '2026-11-24', total: 350 }
    ];

    const csv = generateCsv(headers, rows);
    assert.ok(csv.startsWith('\uFEFF')); // BOM UTF-8
    assert.ok(csv.includes('Periodo;Total (Bs)'));
    assert.ok(csv.includes('2026-11-23;200'));
  });

  test('parseCsv parsea correctamente filas con delimitador coma o punto y coma', () => {
    const csvContent = 'sku;titulo;precio;costo\nVTZ-0001;Chaqueta Denim;120;60\nVTZ-0002;Polera Retro;80;35';
    const parsed = parseCsv(csvContent);

    assert.strictEqual(parsed.length, 2);
    assert.strictEqual(parsed[0].datos.sku, 'VTZ-0001');
    assert.strictEqual(parsed[0].datos.precio, '120');
    assert.strictEqual(parsed[1].datos.sku, 'VTZ-0002');
  });
});
