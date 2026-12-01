import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { env } from '@/lib/env';
import { importSalesCsv } from '@/services/adminService';
import { FILE_FIELD_CLASS, LABEL_CLASS } from '../formFields';
import { formatCount } from '../dashboard/format';
import { ErrorNotice, Panel } from './Panel';

// Los mismos Content-Type que acepta uploadSalesCsv en el Core API.
const ACCEPTED_CSV_TYPES = ['.csv', 'text/csv', 'application/vnd.ms-excel'];

function ImportSummary({ result }) {
  return (
    <div role="status" className="mt-4 text-sm text-ink">
      <p>
        Ventas importadas: {formatCount(result.importadas)} · Filas con error: {formatCount(result.fallidas.length)}
      </p>
      {result.fallidas.length > 0 && (
        <ul className="mt-2 list-disc pl-5 text-xs text-strong">
          {result.fallidas.map((failure) => (
            <li key={failure.fila}>
              Fila {failure.fila}: {failure.error}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Importación de ventas históricas desde un CSV (RF-22); al terminar refresca los indicadores de Finanzas. */
export function ImportSalesPanel({ onImported }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      setResult(await importSalesCsv(new FormData(form).get('archivo')));
      form.reset();
      onImported?.();
    } catch (importError) {
      setError(importError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="Importar ventas" description={`Carga ventas anteriores desde un archivo CSV de hasta ${env.docsMaxMb} MB.`}>
      {/* Columnas que lee ReporteService.importarVentas del Core API; la primera fila debe ser la cabecera. */}
      <p className="mt-3 text-xs text-strong">
        Primera fila con los nombres de columna, separados por coma o punto y coma. Columnas que se leen: fecha, prenda (o titulo,
        producto, descripcion), precio (o monto, total, precio_unitario), costo, sku, talla y codigo_orden.
      </p>
      <form onSubmit={handleSubmit} className="mt-4 flex flex-wrap items-end gap-4">
        <label className={`${LABEL_CLASS} min-w-0 flex-1 basis-64`}>
          Archivo CSV
          <input name="archivo" type="file" required accept={ACCEPTED_CSV_TYPES.join(',')} className={FILE_FIELD_CLASS} />
        </label>
        <Button type="submit" size="sm" disabled={busy}>
          {busy ? 'Importando…' : 'Importar ventas'}
        </Button>
      </form>
      {error && <ErrorNotice error={error} />}
      {result && <ImportSummary result={result} />}
    </Panel>
  );
}
