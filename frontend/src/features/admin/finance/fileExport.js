import { exportReportCsv } from '@/services/adminService';

/** Descarga un Blob con el nombre indicado sin abrir otra pestaña. */
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  // Se libera después del clic: algunos navegadores leen el enlace de forma asíncrona.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** Descarga un reporte en CSV con el nombre que arma el Core API: `<tipo>-<desde>_<hasta>.csv`. */
export async function downloadReportCsv(type, query) {
  const period = [query.desde, query.hasta].filter(Boolean).join('_');
  downloadBlob(await exportReportCsv(type, query), `${type}${period ? `-${period}` : ''}.csv`);
}
