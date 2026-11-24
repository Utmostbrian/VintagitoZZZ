import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useAsync } from '@/hooks/useAsync';
import { getDashboard } from '@/services/adminService';
import { InventoryDonut } from './InventoryDonut';
import { KpiStrip } from './KpiStrip';
import { LivePreview } from './LivePreview';
import { QuickActions } from './QuickActions';
import { SalesChart } from './SalesChart';

const DAY_MS = 86_400_000;
const PERIOD_DAYS = [7, 30, 90];
const DEFAULT_PERIOD_DAYS = 30;

const periodEndingNow = (days) => {
  const until = Date.now();
  return { desde: new Date(until - days * DAY_MS).toISOString(), hasta: new Date(until).toISOString() };
};

function PeriodSelect({ value, onChange }) {
  return (
    <label className="relative lg:mt-1">
      <span className="sr-only">Periodo del resumen</span>
      <select
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="min-h-11 appearance-none rounded-[6px] border border-field bg-paper px-4 text-[0.8rem] text-strong lg:min-h-10 lg:w-[116px] lg:px-[13px] lg:text-xs"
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

function SummaryLoading() {
  return <p role="status">Cargando el resumen…</p>;
}

function SummaryError({ onRetry }) {
  return (
    <p role="alert">
      No se pudo cargar el resumen; puede que el servidor esté despertando.{' '}
      <button type="button" onClick={onRetry} className="min-h-11 font-semibold underline underline-offset-2">
        Reintentar
      </button>
    </p>
  );
}

function Summary({ data, periodLabel }) {
  const total = data.kpis.ventas.valor;
  return (
    <>
      <KpiStrip weeks={data.ventas_semanales} total={total} periodLabel={periodLabel} />
      <div className="mt-12 grid gap-12 lg:mt-[52px] lg:grid-cols-[minmax(0,1fr)_310px] lg:gap-16">
        <SalesChart weeks={data.ventas_semanales} total={total} periodLabel={periodLabel} />
        <InventoryDonut inventory={data.inventario} />
      </div>
    </>
  );
}

/** P-09 Dashboard (RF-27): saludo, vista en vivo de la tienda, KPI del periodo y accesos rápidos. */
export default function Dashboard() {
  const { user } = useAuth();
  const [periodDays, setPeriodDays] = useState(DEFAULT_PERIOD_DAYS);
  const summary = useAsync(() => getDashboard(periodEndingNow(periodDays)), [periodDays]);
  const firstName = user.nombre.split(/\s+/)[0];

  return (
    <div className="space-y-14 lg:ml-[3px] lg:-mr-[2px] lg:space-y-[50px]">
      <div className="space-y-6 lg:space-y-[33px]">
        <h1 className="px-2 font-heading text-[2.1rem] leading-tight">¡Hola, {firstName}!</h1>
        <LivePreview />
      </div>
      <section aria-labelledby="dashboard-summary" className="space-y-12 lg:space-y-[51px]">
        <div className="flex flex-wrap items-center justify-between gap-4 lg:items-start">
          <h2 id="dashboard-summary" className="lg:mt-[5px] font-heading text-[1.9rem] leading-tight">
            Este es el resumen de VINTAGITOZZZ
          </h2>
          <PeriodSelect value={periodDays} onChange={setPeriodDays} />
        </div>
        {summary.status === 'loading' && <SummaryLoading />}
        {summary.status === 'error' && <SummaryError onRetry={summary.reload} />}
        {summary.status === 'success' && <Summary data={summary.data} periodLabel={`los últimos ${periodDays} días`} />}
      </section>
      <QuickActions onProductAdded={summary.reload} />
    </div>
  );
}
