import { useMemo, useState } from 'react';
import { useAsync } from '@/hooks/useAsync';
import { getReport } from '@/services/adminService';
import { ExpenseDonut } from './ExpenseDonut';
import { FinanceKpis } from './FinanceKpis';
import { FinancialReports } from './FinancialReports';
import { ImportSalesPanel } from './ImportSalesPanel';
import { lastDaysRange } from './financePeriods';
import { IncomeExpenseChart } from './IncomeExpenseChart';
import { ErrorNotice, LoadingNotice } from './Panel';
import { SelectButton } from './SelectButton';

const PERIOD_OPTIONS = [7, 30, 90].map((days) => ({ value: days, label: `Últimos ${days} días` }));
const DEFAULT_PERIOD_DAYS = 30;

function FinanceOverview({ overview }) {
  if (overview.status === 'error') return <ErrorNotice error={overview.error} />;
  if (overview.status === 'loading') return <LoadingNotice>Cargando indicadores…</LoadingNotice>;
  const { kpis, serie, gastos_por_categoria: categories } = overview.data;
  return (
    <>
      <FinanceKpis kpis={kpis} />
      <div className="mt-[45px] grid items-start gap-8 xl:grid-cols-[744fr_376fr]">
        <IncomeExpenseChart serie={serie} />
        <ExpenseDonut categories={categories} total={kpis.gastos.valor} />
      </div>
    </>
  );
}

/** P-11 Finanzas (wireframe SUPER ADMIN 05): indicadores, evolución, gastos por categoría y reportes (RF-21). */
export default function Finance() {
  const [periodDays, setPeriodDays] = useState(DEFAULT_PERIOD_DAYS);
  const range = useMemo(() => lastDaysRange(periodDays), [periodDays]);
  const overview = useAsync(() => getReport('finanzas', range), [range]);

  return (
    <div className="flex flex-col lg:px-8">
      <header className="mb-[53px] flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="mt-1.5 font-heading text-4xl text-ink">Finanzas</h1>
          <p className="mt-1.5 text-sm text-strong">Consulta el rendimiento financiero de tu tienda.</p>
        </div>
        <div className="mt-2">
          <SelectButton label="Período" value={periodDays} options={PERIOD_OPTIONS} onChange={(days) => setPeriodDays(Number(days))} />
        </div>
      </header>
      <FinanceOverview overview={overview} />
      <div className="mt-6">
        <FinancialReports />
      </div>
      <div className="mt-6">
        <ImportSalesPanel onImported={overview.reload} />
      </div>
    </div>
  );
}
