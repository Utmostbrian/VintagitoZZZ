import { render } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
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
});
