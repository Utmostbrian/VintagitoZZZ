import { HttpResponse } from 'msw';

// Excel en español usa «;» como separador de lista y necesita el BOM para leer UTF-8 (RF-21).
const DELIMITER = ';';
const BOM = '\uFEFF';
const FORMULA_PREFIX = /^[=+\-@\t\r]/;

function escapeCell(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return String(value);
  // Un texto importado que empieza con «=» se abriría como fórmula en Excel (inyección CSV).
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

/**
 * Lee un CSV con «,» o «;» (se detecta en el encabezado), campos entre comillas y BOM opcional.
 * Cada fila conserva la línea del archivo donde empieza, para informar errores aunque haya líneas en blanco.
 */
export function parseCsv(text) {
  const content = text.replace(/^\uFEFF/, '');
  const firstLine = content.split(/\r?\n/, 1)[0];
  const delimiter = firstLine.split(';').length > firstLine.split(',').length ? ';' : ',';
  const rows = [{ line: 1, cells: [] }];
  let line = 1;
  let cell = '';
  let quoted = false;
  for (let index = 0; index < content.length; index += 1) {
    const char = content[index];
    if (char === '\n') line += 1;
    if (quoted) {
      if (char === '"' && content[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (char === '"') quoted = false;
      else cell += char;
    } else if (char === '"') quoted = true;
    else if (char === delimiter) {
      rows.at(-1).cells.push(cell);
      cell = '';
    } else if (char === '\n') {
      rows.at(-1).cells.push(cell.replace(/\r$/, ''));
      rows.push({ line, cells: [] });
      cell = '';
    } else cell += char;
  }
  rows.at(-1).cells.push(cell.replace(/\r$/, ''));
  return rows.filter((row) => row.cells.some((value) => value.trim() !== ''));
}
