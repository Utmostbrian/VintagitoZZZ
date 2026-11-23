import { useCallback, useMemo, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useAsync } from '@/hooks/useAsync';
import { formatPrice } from '@/lib/money';
import { getReport } from '@/services/adminService';
import { downloadReportCsv } from './fileExport';
import { formatDayRange, formatMonth, monthThirds, previousMonth, recentMonths } from './financePeriods';
import { ErrorNotice, Panel } from './Panel';
import { PrintableReport } from './PrintableReport';

const MONTHS_SHOWN = 12;
const COLUMNS = ['Fecha', 'Ingresos', 'Gastos', 'Ganancias', 'Pedidos'];

const loadThirds = (month) =>
  Promise.all(
    monthThirds(month).map((range) =>
      getReport('finanzas', range).then((report) => ({ range, label: formatDayRange(range, { withYear: true }), report })),
    ),
  );

function MonthSelect({ months, value, onChange }) {
  return (
    <label className="relative">
      <span className="sr-only">Mes</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-11 appearance-none rounded-(--radius-panel) border border-receipt bg-paper py-2 pr-9 pl-4 text-sm text-ink"
      >
        {months.map((month) => (
          <option key={month} value={month}>
            {formatMonth(month)}
          </option>
        ))}
      </select>
      <Icon name="chevron-down" className="pointer-events-none absolute top-1/2 right-3 size-3 -translate-y-1/2" />
    </label>
  );
}

function ExportButton({ children, label, onClick }) {
  return (
    <Button variant="outline" size="sm" onClick={onClick} aria-label={label} className="rounded-(--radius-panel) border border-receipt font-sans font-medium">
      {children}
      <Icon name="arrow-left" className="size-3.5 -rotate-90" />
    </Button>
  );
}

/** «Reportes financieros» de P-11: el mes en tres tramos, cada uno exportable a CSV o PDF (RF-21). */
export function FinancialReports() {
  const { notify } = useToast();
  const months = useMemo(() => recentMonths(MONTHS_SHOWN), []);
  const [month, setMonth] = useState(previousMonth);
  const [printing, setPrinting] = useState(null);
  const thirds = useAsync(() => loadThirds(month), [month]);
  const stopPrinting = useCallback(() => setPrinting(null), []);

  const exportCsv = ({ range }) =>
    downloadReportCsv('finanzas', range).catch((error) => notify(error.message));

  return (
    <Panel
      title="Reportes financieros"
      description="Consulta y exporta la información de tu negocio."
      actions={<MonthSelect months={months} value={month} onChange={setMonth} />}
    >
      {thirds.status === 'loading' && <Skeleton className="h-48 rounded-(--radius-panel)" />}
      {thirds.status === 'error' && <ErrorNotice error={thirds.error} onRetry={thirds.reload} />}
      {thirds.status === 'success' && (
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <caption className="sr-only">Reportes de {formatMonth(month)}</caption>
            <thead className="bg-canvas text-xs uppercase text-strong">
              <tr>
                {COLUMNS.map((column) => (
                  <th key={column} scope="col" className="px-4 py-3 text-center font-medium">
                    {column}
                  </th>
                ))}
                <th scope="col">
                  <span className="sr-only">Exportar</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {thirds.data.map((third) => {
                const { kpis } = third.report;
                return (
                  <tr key={third.range.desde} className="border-b border-receipt text-center text-ink last:border-0">
                    <td className="px-4 py-3">{third.label}</td>
                    <td className="px-4 py-3">{formatPrice(kpis.ingresos.valor)}</td>
                    <td className="px-4 py-3">{formatPrice(kpis.gastos.valor)}</td>
                    <td className="px-4 py-3">{formatPrice(kpis.ganancia_neta.valor)}</td>
                    <td className="px-4 py-3">{kpis.pedidos.valor}</td>
                    <td className="py-2 pl-4">
                      <div className="flex justify-end gap-3">
                        <ExportButton label={`Exportar CSV del ${third.label}`} onClick={() => exportCsv(third)}>
                          Exportar CSV
                        </ExportButton>
                        <ExportButton label={`Exportar PDF del ${third.label}`} onClick={() => setPrinting(third)}>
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
      )}
      {printing && <PrintableReport title={`Reporte financiero ${printing.label}`} report={printing.report} onDone={stopPrinting} />}
    </Panel>
  );
}
