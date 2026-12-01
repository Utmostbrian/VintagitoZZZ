import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useAsync } from '@/hooks/useAsync';
import { getForecast, trainForecast } from '@/services/adminService';
import { WeeklyLineChart } from '../dashboard/SalesChart';
import { formatCount, formatWeekLong } from '../dashboard/format';
import { EmptyNotice, LoadingNotice, Panel } from '../finance/Panel';
import { formatCell } from '../finance/reportFormat';
import { RetryAlert } from '../inventory/RetryAlert';

// Código del 503 que el Core API devuelve cuando el servicio de IA no responde (aiServiceClient.js).
const AI_UNAVAILABLE_CODE = 'IA_NO_DISPONIBLE';
const AI_UNAVAILABLE_MESSAGE = 'El servicio de IA no está disponible; los reportes siguen funcionando.';
const DAYS_PER_WEEK = 7;
const ORIGIN_LABELS = { modelo: 'modelo de IA', promedio_movil: 'promedio móvil' };

const friendlyMessage = (error) => (error.code === AI_UNAVAILABLE_CODE ? AI_UNAVAILABLE_MESSAGE : error.message);
const roundTenth = (value) => Math.round(value * 10) / 10;

/**
 * Semana (lunes) a { desde, hasta } en hora local, con `hasta` exclusivo como los tramos del dashboard. La API manda la
 * semana como fecha ISO completa (2026-11-30T00:00:00.000Z); se toma solo el día para no correrla por la zona horaria.
 */
function weekRange(monday) {
  const start = new Date(`${monday.slice(0, 10)}T00:00:00`);
  const end = new Date(start);
  end.setDate(start.getDate() + DAYS_PER_WEEK);
  return { desde: start.toISOString(), hasta: end.toISOString() };
}

/** Suma las prendas esperadas de todas las combinaciones estilo × tipo por semana. */
function weeklyTotals(predictions) {
  const byWeek = new Map();
  for (const { semana, esperado, minimo, maximo } of predictions) {
    const week = byWeek.get(semana) ?? { semana, esperado: 0, minimo: 0, maximo: 0 };
    byWeek.set(semana, { semana, esperado: week.esperado + esperado, minimo: week.minimo + minimo, maximo: week.maximo + maximo });
  }
  return [...byWeek.values()]
    .sort((a, b) => a.semana.localeCompare(b.semana))
    .map((week) => ({
      ...weekRange(week.semana),
      monto: roundTenth(week.esperado),
      minimo: roundTenth(week.minimo),
      maximo: roundTenth(week.maximo),
    }));
}

function ForecastDetails({ forecast }) {
  const weeks = weeklyTotals(forecast.predicciones);
  if (!weeks.length) return <EmptyNotice>Todavía no hay predicciones. Pulsa «Entrenar» para calcular la primera.</EmptyNotice>;
  return (
    <>
      <p className="mt-3 text-xs text-strong">
        Calculada el {formatCell(forecast.fecha_entrenamiento, 'fecha')} con {ORIGIN_LABELS[forecast.origen] ?? forecast.origen} sobre{' '}
        {formatCount(forecast.semanas_usadas)} semanas de ventas.
        {forecast.mae_modelo != null && ` Error medio: ${formatCount(roundTenth(forecast.mae_modelo))} prendas por semana.`}
      </p>
      <WeeklyLineChart weeks={weeks} formatValue={formatCount} />
      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[420px] text-left text-xs text-ink">
          <caption className="sr-only">Prendas que se espera vender por semana</caption>
          <thead className="bg-canvas text-[10px] font-semibold uppercase text-strong">
            <tr>
              <th scope="col" className="py-2.5 pl-2">Semana</th>
              <th scope="col" className="py-2.5">Prendas esperadas</th>
              <th scope="col" className="py-2.5">Rango probable</th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((week) => (
              <tr key={week.desde} className="border-b border-field last:border-0">
                <th scope="row" className="py-2 pl-2 font-normal">{formatWeekLong(week)}</th>
                <td className="py-2">{formatCount(week.monto)}</td>
                <td className="py-2">
                  {formatCount(week.minimo)} – {formatCount(week.maximo)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** Predicción de ventas semanales (RF-23): consulta la última guardada y permite reentrenarla. */
export default function Forecast() {
  const forecast = useAsync(getForecast, []);
  const [training, setTraining] = useState(false);
  const [trainError, setTrainError] = useState(null);

  async function handleTrain() {
    setTraining(true);
    setTrainError(null);
    try {
      await trainForecast();
      forecast.reload();
    } catch (error) {
      setTrainError(error);
    } finally {
      setTraining(false);
    }
  }

  const trainButton = (
    <Button size="sm" onClick={handleTrain} disabled={training}>
      {training ? 'Entrenando…' : 'Entrenar'}
    </Button>
  );

  return (
    <div className="flex flex-col gap-6 lg:px-8">
      <header>
        <h1 className="mt-1.5 font-heading text-4xl text-ink">Predicción</h1>
        <p className="mt-1.5 text-sm text-strong">Estima cuántas prendas venderás en las próximas semanas.</p>
      </header>
      <Panel title="Ventas esperadas por semana" description="Prendas que se espera vender, sumando todos los estilos y tipos." actions={trainButton}>
        {training && <LoadingNotice>Entrenando la predicción; puede tardar un momento…</LoadingNotice>}
        {trainError && (
          <p role="alert" className="py-4 text-sm text-ink">
            {friendlyMessage(trainError)}
          </p>
        )}
        {forecast.status === 'loading' && <LoadingNotice>Cargando predicción…</LoadingNotice>}
        {forecast.status === 'error' && (
          <RetryAlert message={friendlyMessage(forecast.error)} onRetry={forecast.reload} className="py-6 text-sm" />
        )}
        {forecast.status === 'success' && <ForecastDetails forecast={forecast.data} />}
      </Panel>
    </div>
  );
}
