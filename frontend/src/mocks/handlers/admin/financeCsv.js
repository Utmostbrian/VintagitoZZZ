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

const toCsv = (columns, rows) =>
  [columns.map((column) => column.etiqueta), ...rows.map((row) => columns.map((column) => row[column.clave]))]
    .map((cells) => cells.map(escapeCell).join(DELIMITER))
    .join('\r\n');

export const csvResponse = (filename, columns, rows) =>
  new HttpResponse(BOM + toCsv(columns, rows), {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${filename}"` },
  });
