import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useAsync } from '@/hooks/useAsync';
import { getDashboard } from '@/services/adminService';
import { PeriodSelect } from '../shell/PeriodSelect';
import { InventoryDonut } from './InventoryDonut';
import { KpiStrip } from './KpiStrip';
import { LivePreview } from './LivePreview';
import { QuickActions } from './QuickActions';
import { SalesChart } from './SalesChart';

const DAY_MS = 86_400_000;
const DEFAULT_PERIOD_DAYS = 30;

const periodEndingNow = (days) => {
  const until = Date.now();
  return { desde: new Date(until - days * DAY_MS).toISOString(), hasta: new Date(until).toISOString() };
};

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

function Summary({ data }) {
  return (
    <>
      <KpiStrip kpis={data.kpis} />
      <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_310px] lg:gap-16">
        <SalesChart weeks={data.ventas_semanales} total={data.kpis.ventas.valor} />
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
    <div className="space-y-14 lg:space-y-20">
      <div className="space-y-6">
        <h1 className="px-2 font-heading text-[2.1rem] leading-tight">¡Hola, {firstName}!</h1>
        <LivePreview />
      </div>
      <section aria-labelledby="dashboard-summary" className="space-y-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 id="dashboard-summary" className="font-heading text-[1.9rem] leading-tight">
            Este es el resumen de VINTAGITOZZZ
          </h2>
          <PeriodSelect label="Periodo del resumen" value={periodDays} onChange={setPeriodDays} />
        </div>
        {summary.status === 'loading' && <SummaryLoading />}
        {summary.status === 'error' && <SummaryError onRetry={summary.reload} />}
        {summary.status === 'success' && <Summary data={summary.data} />}
      </section>
      <QuickActions />
    </div>
  );
}
