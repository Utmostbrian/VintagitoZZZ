import { render, screen, within } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatPrice } from '@/lib/money';
import { PrintableReport } from './PrintableReport';

const REPORT = { resumen: [], columnas: [], filas: [] };

afterEach(() => vi.restoreAllMocks());

describe('PrintableReport', () => {
  it('abre el diálogo de impresión una sola vez aunque StrictMode repita el efecto', () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    render(
      <StrictMode>
        <PrintableReport title="Reporte" report={REPORT} onDone={() => {}} />
      </StrictMode>,
    );
    expect(print).toHaveBeenCalledTimes(1);
  });

  it('imprime las prendas vendidas con las mismas columnas y el mismo orden que el CSV (TRD §5)', () => {
    vi.spyOn(window, 'print').mockImplementation(() => {});
    const columns = [
      ['fecha', 'Fecha', 'fecha'], ['pedido', 'Pedido', 'texto'], ['prenda', 'Prenda', 'texto'], ['sku', 'SKU', 'texto'],
      ['precio_venta', 'Precio de venta', 'moneda'], ['precio_compra', 'Precio de compra', 'moneda'], ['ganancia_bruta', 'Ganancia bruta', 'moneda'],
    ].map(([clave, etiqueta, formato]) => ({ clave, etiqueta, formato }));
    const detail = {
      titulo: 'Prendas vendidas',
      columnas: columns,
      filas: [{ fecha: '2026-10-05', pedido: 'ORD-1', prenda: 'Blazer', sku: 'SKU-1', precio_venta: 80, precio_compra: null, ganancia_bruta: null }],
    };
    render(<PrintableReport title="Reporte" report={{ ...REPORT, detalle_prendas: detail }} onDone={() => {}} />);

    expect(screen.getByRole('heading', { name: 'Prendas vendidas' })).toBeInTheDocument();
    const table = within(screen.getByRole('table', { name: 'Prendas vendidas' }));
    expect(table.getAllByRole('columnheader').map((header) => header.textContent)).toEqual(columns.map((column) => column.etiqueta));
    expect(table.getAllByRole('cell').slice(4).map((cell) => cell.textContent)).toEqual([formatPrice(80), '—', '—']);
  });
});
