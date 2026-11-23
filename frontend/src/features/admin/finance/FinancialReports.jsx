import { useCallback, useMemo, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { useAsync } from '@/hooks/useAsync';
import { formatPrice } from '@/lib/money';
import { getReport } from '@/services/adminService';
import { downloadReportCsv } from './fileExport';
import { formatDayRange, formatMonth, monthThirds, previousMonth, recentMonths } from './financePeriods';
import { ErrorNotice, LoadingNotice, Panel } from './Panel';
import { PrintableReport } from './PrintableReport';
import { SelectButton } from './SelectButton';

const MONTHS_SHOWN = 12;

/**
 * Columnas de la tabla del wireframe (1104 px de ancho útil). Los anchos y la sangría lateral
 * centran cada texto en la misma x que el dibujo, que no reparte las columnas de forma pareja.
 */
const COLUMNS = [
  { label: 'Fecha', width: 'w-[19.44%]', inset: 'pr-[5.11%]' },
  { label: 'Ingresos', width: 'w-[18.43%]', inset: 'pl-[7.12%]' },
  { label: 'Gastos', width: 'w-[12.17%]', inset: '' },
  { label: 'Ganancias', width: 'w-[12.42%]', inset: '' },
  { label: 'Pedidos', width: 'w-[12.52%]', inset: '' },
];

const loadThirds = (month) =>
  Promise.all(
    monthThirds(month).map((range) =>
      getReport('finanzas', range).then((report) => ({ range, label: formatDayRange(range, { withYear: true }), report })),
    ),
  );

function ExportButton({ children, label, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="relative inline-flex h-10 w-[120px] items-center justify-between rounded-[6px] border border-field bg-paper px-[15px] text-xs font-medium text-ink transition-colors before:absolute before:inset-x-0 before:-inset-y-0.5 hover:bg-canvas"
    >
      {children}
      <Icon name="arrow-left" className="size-3 -rotate-90" />
    </button>
  );
}

function ThirdsTable({ month, thirds, onExportCsv, onExportPdf }) {
  return (
    <div className="relative mt-[18px] overflow-x-auto">
      <table className="w-full min-w-[1024px] table-fixed border-separate border-spacing-0 text-xs">
        <caption className="sr-only">Reportes de {formatMonth(month)}</caption>
        <thead className="text-[10px] leading-none font-semibold uppercase text-strong">
          <tr>
            {COLUMNS.map((column) => (
              <th key={column.label} scope="col" className={`bg-canvas pt-[11px] pb-[9px] text-center font-semibold first:rounded-l-[4px] ${column.width} ${column.inset}`}>
                {column.label}
              </th>
            ))}
            <th scope="col" className="rounded-r-[4px] bg-canvas">
              <span className="sr-only">Exportar</span>
            </th>
          </tr>
        </thead>
        <tbody className="text-ink">
          {thirds.map((third) => {
            const { kpis } = third.report;
            const values = [third.label, formatPrice(kpis.ingresos.valor), formatPrice(kpis.gastos.valor), formatPrice(kpis.ganancia_neta.valor), kpis.pedidos.valor];
            return (
              <tr key={third.range.desde} className="group">
                {values.map((value, index) => (
                  <td key={COLUMNS[index].label} className={`border-b border-field pt-1.5 pb-[9px] text-center group-first:pt-2.5 group-last:border-0 group-last:pt-[7px] ${COLUMNS[index].inset}`}>
                    {value}
                  </td>
                ))}
                <td className="border-b border-field pt-1.5 pr-[1.68%] pb-[9px] group-first:pt-2.5 group-last:border-0 group-last:pt-[7px]">
                  <div className="flex justify-end gap-4">
                    <ExportButton label={`Exportar CSV del ${third.label}`} onClick={() => onExportCsv(third)}>
                      Exportar CSV
                    </ExportButton>
                    <ExportButton label={`Exportar PDF del ${third.label}`} onClick={() => onExportPdf(third)}>
                      Exportar PDF
                    </ExportButton>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** «Reportes financieros» de P-11: el mes en tres tramos, cada uno exportable a CSV o PDF (RF-21). */
export function FinancialReports() {
  const monthOptions = useMemo(() => recentMonths(MONTHS_SHOWN).map((value) => ({ value, label: formatMonth(value) })), []);
  const [month, setMonth] = useState(previousMonth);
  const [printing, setPrinting] = useState(null);
  const [exportError, setExportError] = useState(null);
  const thirds = useAsync(() => loadThirds(month), [month]);
  const stopPrinting = useCallback(() => setPrinting(null), []);

  const exportCsv = ({ range }) => {
    setExportError(null);
    downloadReportCsv('finanzas', range).catch(setExportError);
  };

  return (
    <Panel
      title="Reportes financieros"
      description="Consulta y exporta la información de tu negocio."
      actions={
        <div className="-mt-px">
          <SelectButton label="Mes" value={month} options={monthOptions} onChange={setMonth} withChevron />
        </div>
      }
      className="pb-3"
    >
      {thirds.status === 'loading' && <LoadingNotice>Cargando reportes…</LoadingNotice>}
      {thirds.status === 'error' && <ErrorNotice error={thirds.error} />}
      {thirds.status === 'success' && <ThirdsTable month={month} thirds={thirds.data} onExportCsv={exportCsv} onExportPdf={setPrinting} />}
      {exportError && <ErrorNotice error={exportError} />}
      {printing && <PrintableReport title={`Reporte financiero ${printing.label}`} report={printing.report} onDone={stopPrinting} />}
    </Panel>
  );
}
