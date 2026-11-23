import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useAsync } from '@/hooks/useAsync';
import { env } from '@/lib/env';
import { formatPrice } from '@/lib/money';
import { adminOrders } from '@/services/adminService';
import { CustomerCard } from './CustomerCard';
import { SelectField, TextField } from './fields';
import { ORDER_STATUS_LABELS, statusLabel, toOptions } from './labels';
import { EmptyNotice, ErrorNotice, Panel } from './Panel';
import { formatDate } from './reportFormat';

const CANCELLED = 'cancelado';
const COLUMNS = ['Pedido', 'Cliente', 'Fecha', 'Total', 'Estado', 'Acciones'];
const timeFormatter = new Intl.DateTimeFormat(env.locale, { hour: '2-digit', minute: '2-digit' });
const dateTimeFormatter = new Intl.DateTimeFormat(env.locale, { dateStyle: 'short', timeStyle: 'short' });

function OrderHistory({ order }) {
  return (
    <details className="mt-1 text-xs text-line">
      {/* El interlineado centra el texto sin sacar al summary de list-item, que es lo que pinta el triángulo. */}
      <summary className="min-h-11 cursor-pointer leading-11">Historial</summary>
      <ol aria-label={`Historial de ${order.codigo_orden}`} className="mt-1 space-y-1">
        {order.historial_estados.map((entry) => (
          <li key={`${entry.estado}-${entry.fecha}`}>
            {statusLabel(entry.estado)} · {dateTimeFormatter.format(new Date(entry.fecha))}
            {entry.actor ? ` · ${entry.actor}` : ''}
          </li>
        ))}
      </ol>
    </details>
  );
}

function OrderRow({ order, busy, onChangeState, onExtend, onOpenCustomer }) {
  return (
    <tr className="border-b border-receipt align-top last:border-0">
      <td className="px-4 py-3 font-medium text-ink">{order.codigo_orden}</td>
      <td className="px-4 py-3">
        {order.cliente?._id ? (
          <button type="button" onClick={() => onOpenCustomer(order.cliente)} className="min-h-11 text-left underline">
            {order.cliente.nombre}
          </button>
        ) : (
          '—'
        )}
      </td>
      <td className="px-4 py-3">{formatDate(order.createdAt)}</td>
      <td className="px-4 py-3">{formatPrice(order.total)}</td>
      <td className="px-4 py-3">
        <span className="text-ink">{statusLabel(order.estado_flujo)}</span>
        <OrderHistory order={order} />
      </td>
      <td className="px-4 py-3">
        <div className="flex flex-wrap gap-2">
          {order.siguientes_estados.map((state) => (
            <Button key={state} variant="outline" size="sm" disabled={busy} aria-label={`Pasar ${order.codigo_orden} a ${statusLabel(state)}`} onClick={() => onChangeState(order, state)}>
              {statusLabel(state)}
            </Button>
          ))}
          {order.reserva_extensible && (
            <Button variant="outline" size="sm" disabled={busy} aria-label={`Extender reserva de ${order.codigo_orden}`} onClick={() => onExtend(order)}>
              Extender reserva
            </Button>
          )}
        </div>
      </td>
    </tr>
  );
}

/** Bandeja de pedidos (RF-18): filtros, cambio de estado validado por el servidor y extensión de reserva. */
export function OrdersInbox() {
  const { notify } = useToast();
  const [filters, setFilters] = useState({ estado: '', desde: '', hasta: '' });
  const [busyCode, setBusyCode] = useState(null);
  const [customer, setCustomer] = useState(null);
  const orders = useAsync(() => adminOrders.list(filters), [filters]);
  const setFilter = (key) => (event) => setFilters((current) => ({ ...current, [key]: event.target.value }));

  // Con o sin error se recarga: un 409 significa que otra sesión cambió el pedido (TRD 4.6).
  const updateOrder = async (order, body, successMessage) => {
    setBusyCode(order.codigo_orden);
    try {
      notify(successMessage(await adminOrders.update(order.codigo_orden, body)));
    } catch (error) {
      notify(error.message);
    } finally {
      setBusyCode(null);
      orders.reload();
    }
  };

  const changeState = (order, state) => {
    if (state === CANCELLED && !window.confirm(`¿Cancelar ${order.codigo_orden}? Las prendas reservadas vuelven a estar disponibles.`)) return;
    updateOrder(order, { estado_flujo: state }, () => `${order.codigo_orden} pasó a ${statusLabel(state)}`);
  };
  const extendReservation = (order) =>
    updateOrder(order, { extender_reserva: true }, (updated) => `Reserva de ${order.codigo_orden} extendida hasta las ${timeFormatter.format(new Date(updated.reserva_expira))}`);

  return (
    <Panel title="Pedidos" description="Revisa los pedidos, cambia su estado y consulta su historial.">
      <div className="grid gap-4 sm:grid-cols-3">
        <SelectField label="Estado" value={filters.estado} onChange={setFilter('estado')} emptyLabel="Todos" options={toOptions(ORDER_STATUS_LABELS)} />
        <TextField label="Desde" type="date" value={filters.desde} onChange={setFilter('desde')} />
        <TextField label="Hasta" type="date" value={filters.hasta} onChange={setFilter('hasta')} />
      </div>
      <div className="mt-5" aria-busy={orders.status === 'loading'}>
        {orders.status === 'error' && <ErrorNotice error={orders.error} onRetry={orders.reload} />}
        {!orders.data && orders.status === 'loading' && <Skeleton className="h-48 rounded-(--radius-panel)" />}
        {orders.data && !orders.data.items.length && <EmptyNotice>No hay pedidos con estos filtros.</EmptyNotice>}
        {orders.data?.items.length > 0 && (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <caption className="sr-only">Pedidos</caption>
              <thead className="bg-canvas text-xs uppercase text-strong">
                <tr>
                  {COLUMNS.map((column) => (
                    <th key={column} scope="col" className="px-4 py-3 font-medium">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {orders.data.items.map((order) => (
                  <OrderRow
                    key={order.codigo_orden}
                    order={order}
                    busy={busyCode === order.codigo_orden}
                    onChangeState={changeState}
                    onExtend={extendReservation}
                    onOpenCustomer={setCustomer}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {customer && <CustomerCard customer={customer} onClose={() => setCustomer(null)} />}
    </Panel>
  );
}
