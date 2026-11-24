/**
 * Convierte un arreglo de objetos a CSV con BOM UTF-8 para compatibilidad nativa con Excel
 */
export function generateCsv(headers, rows) {
  // BOM UTF-8 (\uFEFF) para que Excel abra acentos y ñ correctamente
  const BOM = '\uFEFF';
  const headerLine = headers.map(h => escapeCsv(h.label)).join(';');
  const dataLines = rows.map(row => {
    return headers.map(h => {
      const val = row[h.key];
      return escapeCsv(val !== undefined && val !== null ? String(val) : '');
    }).join(';');
  });

  return BOM + [headerLine, ...dataLines].join('\r\n');
}

function escapeCsv(val) {
  if (val.includes(';') || val.includes('"') || val.includes('\n') || val.includes('\r')) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

/**
 * Parsea un CSV de texto/buffer a objetos
 */
export function parseCsv(content) {
  const text = content.toString('utf8').replace(/^\uFEFF/, ''); // Quitar BOM si existe
  const lines = text.split(/\r?\n/).filter(line => line.trim().length > 0);
  if (lines.length < 2) return [];

  // Detectar separador (; o ,)
  const firstLine = lines[0];
  const delimiter = firstLine.includes(';') ? ';' : ',';

  const headers = splitCsvLine(firstLine, delimiter).map(h => h.trim().toLowerCase());
  const results = [];

  for (let i = 1; i < lines.length; i++) {
    const values = splitCsvLine(lines[i], delimiter);
    if (values.length === headers.length) {
      const row = {};
      headers.forEach((h, idx) => {
        row[h] = values[idx]?.trim() || '';
      });
      results.push({ fila: i + 1, datos: row });
    }
  }

  return results;
}

function splitCsvLine(line, delimiter) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === delimiter && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}
