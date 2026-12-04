import { HttpResponse } from 'msw';

// Excel en español usa «;» como separador de lista y necesita el BOM para leer UTF-8 (RF-21).
const DELIMITER = ';';
const BOM = '\uFEFF';
const FORMULA_PREFIX = /^[=+\-@\t\r]/;

function escapeCell(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return String(value);
  // Una nota que empieza con «=» se abriría como fórmula en Excel (inyección CSV).
  const text = FORMULA_PREFIX.test(value) ? `'${value}` : String(value);
  return /[";\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

const tableLines = ({ columnas, filas }) =>
  [columnas.map((column) => column.etiqueta), ...filas.map((row) => columnas.map((column) => row[column.clave]))].map((cells) =>
    cells.map(escapeCell).join(DELIMITER),
  );

// Igual que el Core API: las prendas vendidas van debajo de los movimientos, tras una línea vacía y su título.
function toCsv(report) {
  const detail = report.detalle_prendas;
  const detailLines = detail ? ['', escapeCell(detail.titulo), ...tableLines(detail)] : [];
  return [...tableLines(report), ...detailLines].join('\r\n');
}

/** CSV de un reporte con `columnas` y `filas`, más su `detalle_prendas` si lo trae. */
export const csvResponse = (filename, report) =>
  new HttpResponse(BOM + toCsv(report), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${filename}"` },
  });
