import { useMemo, useState } from 'react';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAsync } from '@/hooks/useAsync';
import { getReport } from '@/services/adminService';
import { DocumentsLibrary } from './DocumentsLibrary';
import { ExpenseDonut } from './ExpenseDonut';
import { FinanceKpis } from './FinanceKpis';
import { FinancialReports } from './FinancialReports';
import { lastDaysRange } from './financePeriods';
import { IncomeExpenseChart } from './IncomeExpenseChart';
import { OrdersInbox } from './OrdersInbox';
import { ErrorNotice } from './Panel';
import { ReportsExplorer } from './ReportsExplorer';
import { SalesImport } from './SalesImport';

const PERIOD_DAYS = [7, 30, 90];
const DEFAULT_PERIOD_DAYS = 30;

function PeriodSelect({ value, onChange }) {
  return (
    <label>
      <span className="sr-only">Período</span>
      <select
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="min-h-11 appearance-none rounded-(--radius-panel) border border-receipt bg-paper px-4 py-2 text-sm text-ink"
      >
        {PERIOD_DAYS.map((days) => (
          <option key={days} value={days}>
            Últimos {days} días
          </option>
        ))}
      </select>
    </label>
  );
}

function FinanceOverview({ overview }) {
  if (overview.status === 'error') return <ErrorNotice error={overview.error} onRetry={overview.reload} />;
  if (overview.status === 'loading') {
    return (
      <div className="space-y-8" role="status" aria-label="Cargando indicadores">
        <Skeleton className="h-24 rounded-(--radius-panel)" />
        <Skeleton className="h-80 rounded-(--radius-panel)" />
      </div>
    );
  }
  const { kpis, serie, gastos_por_categoria: categories } = overview.data;
  return (
    <>
      <FinanceKpis kpis={kpis} />
      <div className="grid items-center gap-8 xl:grid-cols-[minmax(0,1fr)_360px]">
        <IncomeExpenseChart serie={serie} />
        <ExpenseDonut categories={categories} total={kpis.gastos.valor} />
      </div>
    </>
  );
}

/** P-11 Finanzas (wireframe SUPER ADMIN 05) y, debajo, las secciones de RF-18 a RF-22 del TRD. */
export default function Finance() {
  const [periodDays, setPeriodDays] = useState(DEFAULT_PERIOD_DAYS);
  const range = useMemo(() => lastDaysRange(periodDays), [periodDays]);
  const overview = useAsync(() => getReport('finanzas', range), [range]);

  return (
    <div className="mx-auto max-w-[1160px] space-y-10">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-4xl text-ink">Finanzas</h1>
          <p className="mt-2 text-strong">Consulta el rendimiento financiero de tu tienda.</p>
        </div>
        <PeriodSelect value={periodDays} onChange={setPeriodDays} />
      </header>
      <FinanceOverview overview={overview} />
      <FinancialReports />
      <OrdersInbox />
      <DocumentsLibrary />
      <ReportsExplorer />
      <SalesImport />
    </div>
  );
}
