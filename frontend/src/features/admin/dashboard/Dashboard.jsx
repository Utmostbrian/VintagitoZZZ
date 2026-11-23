import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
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
    <label className="relative">
      <span className="sr-only">Periodo del resumen</span>
      <select
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="min-h-11 rounded-badge border border-field bg-paper px-4 text-[0.8rem] text-strong"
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
  return (
    <div role="status" aria-label="Cargando el resumen" className="space-y-8">
      <Skeleton className="h-32 rounded-panel" />
      <Skeleton className="h-72 rounded-panel" />
    </div>
  );
}

function SummaryError({ onRetry }) {
  return (
    <div className="rounded-panel border border-field bg-paper p-6 text-strong">
      <p role="alert">No se pudo cargar el resumen. Puede que el servidor esté despertando; prueba de nuevo en unos segundos.</p>
      <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
        Reintentar
      </Button>
    </div>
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
          <PeriodSelect value={periodDays} onChange={setPeriodDays} />
        </div>
        {summary.status === 'loading' && <SummaryLoading />}
        {summary.status === 'error' && <SummaryError onRetry={summary.reload} />}
        {summary.status === 'success' && <Summary data={summary.data} />}
      </section>
      <QuickActions />
    </div>
  );
}
