import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { importSalesCsv } from '@/services/adminService';
import { TextField } from './fields';
import { Panel } from './Panel';

const importedText = (count) => (count === 1 ? '1 venta importada' : `${count} ventas importadas`);

function describeError(error) {
  const missing = error.details?.faltan;
  return missing?.length ? `${error.message}: ${missing.join(', ')}` : error.message;
}

function ImportResult({ result }) {
  return (
    <div role="status" className="mt-4 space-y-2 text-sm">
      <p className="font-medium text-ink">{importedText(result.importadas)}</p>
      {result.fallidas.length > 0 && (
        <ul aria-label="Filas rechazadas" className="space-y-1 text-line">
          {result.fallidas.map((row) => (
            <li key={row.fila}>
              Fila {row.fila}: {row.error}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Importa ventas históricas desde CSV y muestra el resultado fila por fila (RF-22). */
export function SalesImport() {
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const file = event.currentTarget.elements.archivo.files[0];
    if (!file) return setError('Elige un archivo CSV');
    setSending(true);
    setError(null);
    setResult(null);
    try {
      setResult(await importSalesCsv(file));
    } catch (importError) {
      setError(describeError(importError));
    } finally {
      setSending(false);
    }
  };

  return (
    <Panel title="Importar ventas" description="Sube un CSV con las columnas fecha, titulo, estilo, tipo, precio y costo (opcional).">
      <form aria-label="Importar ventas" onSubmit={submit} className="flex flex-wrap items-end gap-4">
        <TextField label="Archivo CSV" name="archivo" type="file" accept=".csv,text/csv" className="min-w-64 flex-1" />
        <Button type="submit" size="sm" disabled={sending}>
          Importar
        </Button>
      </form>
      {error && (
        <p role="alert" className="mt-4 text-sm text-ink">
          {error}
        </p>
      )}
      {result && <ImportResult result={result} />}
    </Panel>
  );
}
