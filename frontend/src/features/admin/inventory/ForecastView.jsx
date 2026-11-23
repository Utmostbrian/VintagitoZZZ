import { useState } from 'react';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useAsync } from '@/hooks/useAsync';
import { env } from '@/lib/env';
import { getForecast, trainForecast } from '@/services/adminService';

const ORIGIN_LABELS = { modelo: 'Modelo entrenado', promedio_movil: 'Promedio móvil' };
const dateFormatter = new Intl.DateTimeFormat(env.locale, { dateStyle: 'medium', timeStyle: 'short' });
const LINK_BUTTON = 'min-h-11 underline';

const nameById = (items, id) => items.find((item) => item._id === id)?.nombre ?? '—';

/** Suma las semanas de cada estilo + tipo: el rango que se lee es el total del horizonte. */
function groupByStyleAndType(rows) {
  const groups = new Map();
  rows.forEach((row) => {
    const key = `${row.estilo_id}|${row.tipo_id}`;
    const group = groups.get(key) ?? { key, estilo_id: row.estilo_id, tipo_id: row.tipo_id, minimo: 0, maximo: 0, esperado: 0, semanas: 0 };
    group.minimo += row.minimo;
    group.maximo += row.maximo;
    group.esperado += row.esperado;
    group.semanas += 1;
    groups.set(key, group);
  });
  return [...groups.values()].sort((first, second) => second.esperado - first.esperado);
}

function ForecastBody({ forecast, taxonomies }) {
  const groups = groupByStyleAndType(forecast.predicciones);
  return (
    <>
      <p className="mt-1 text-sm text-muted">
        Último entrenamiento: {dateFormatter.format(new Date(forecast.fecha_entrenamiento))} · Origen: {ORIGIN_LABELS[forecast.origen] ?? forecast.origen}
      </p>
      {groups.length ? (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((group) => (
            <li key={group.key} className="rounded-(--radius-panel) bg-canvas px-4 py-3">
              <p className="font-semibold">
                {nameById(taxonomies.styles, group.estilo_id)} · {nameById(taxonomies.types, group.tipo_id)}
              </p>
              <p className="text-2xl">
                {Math.round(group.minimo)} a {Math.round(group.maximo)} prendas
              </p>
              <p className="text-xs text-muted">
                En las próximas {group.semanas} semanas; lo más probable, {Math.round(group.esperado)}.
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-muted">Todavía no hay ventas suficientes para predecir la demanda.</p>
      )}
    </>
  );
}

/**
 * Rango de prendas que se espera vender por estilo y tipo (RF-23). Si el servicio de IA no
 * responde, el aviso queda en este bloque y el resto del inventario sigue usable (RNF-09).
 */
export function ForecastView({ taxonomies }) {
  const { notify } = useToast();
  const forecast = useAsync(getForecast, []);
  const [training, setTraining] = useState(false);

  async function handleTrain() {
    setTraining(true);
    try {
      await trainForecast();
      notify('Entrenamiento iniciado: la predicción se actualizará en unos minutos.');
      forecast.reload();
    } catch (error) {
      notify(error.message);
    } finally {
      setTraining(false);
    }
  }

  return (
    <section aria-labelledby="prediccion-titulo" className="rounded-(--radius-panel) bg-paper px-5 py-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="prediccion-titulo" className="text-lg font-semibold text-ink">
          Predicción de demanda
        </h2>
        <button type="button" onClick={handleTrain} disabled={training} className={`${LINK_BUTTON} disabled:opacity-50`}>
          {training ? 'Entrenando…' : 'Volver a entrenar'}
        </button>
      </div>
      {forecast.status === 'error' && (
        <div role="alert" className="mt-4 flex flex-wrap items-center gap-4">
          <p>El servicio de predicción no responde. El inventario sigue disponible; prueba de nuevo en unos minutos.</p>
          <button type="button" onClick={forecast.reload} className={LINK_BUTTON}>
            Reintentar
          </button>
        </div>
      )}
      {forecast.status === 'loading' && !forecast.data && <Skeleton className="mt-4 h-24 w-full" />}
      {forecast.data && <ForecastBody forecast={forecast.data} taxonomies={taxonomies} />}
    </section>
  );
}
