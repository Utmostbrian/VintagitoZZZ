import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ReportSummary, ReportTable } from './ReportTable';

// Al imprimir solo queda el reporte: el resto de la app se oculta sin tocar el layout del panel.
const PRINT_ONLY_REPORT = '@media print { body > :not(.finance-print) { display: none !important; } }';

/** Prendas vendidas del período con su precio de compra y ganancia bruta, en el orden del CSV (TRD §5). */
function SoldItems({ detail }) {
  return (
    <section className="space-y-3">
      <h2 className="font-heading text-xl">{detail.titulo}</h2>
      <ReportTable caption={detail.titulo} columns={detail.columnas} rows={detail.filas} />
    </section>
  );
}

/** «Exportar PDF»: abre el diálogo de impresión del navegador con el reporte (Guardar como PDF). */
export function PrintableReport({ title, report, onDone }) {
  const printRequested = useRef(false);

  useEffect(() => {
    window.addEventListener('afterprint', onDone, { once: true });
    // StrictMode repite el efecto al montar en dev: sin esta marca el diálogo se abriría dos veces.
    if (!printRequested.current) {
      printRequested.current = true;
      window.print();
    }
    return () => window.removeEventListener('afterprint', onDone);
  }, [onDone]);

  return createPortal(
    <div className="finance-print hidden space-y-6 bg-paper p-8 text-ink print:block">
      <style>{PRINT_ONLY_REPORT}</style>
      <h1 className="font-heading text-3xl">{title}</h1>
      <ReportSummary items={report.resumen} />
      <ReportTable caption={title} columns={report.columnas} rows={report.filas} />
      {report.detalle_prendas && <SoldItems detail={report.detalle_prendas} />}
    </div>,
    document.body,
  );
}
