import { useCallback, useState } from 'react';
import { ADMIN_PAGE_SIZE, ORDER_STATES } from '@vintagitozzz/database/constants';
import { Presence } from '@/components/ui/Presence';
import { useAsync } from '@/hooks/useAsync';
import { formatPrice } from '@/lib/money';
import { adminOrders } from '@/services/adminService';
import { EmptyNotice, LoadingNotice, Panel } from '../finance/Panel';
import { formatCell } from '../finance/reportFormat';
import { Dropdown } from '../inventory/Dropdown';
import { RetryAlert } from '../inventory/RetryAlert';
import { PageNav } from '../PageNav';
import { STATE_BADGE_CLASS, TABLE_CLASSES } from '../panelStyles';
import { OrderDetailDialog } from './OrderDetailDialog';
import { ORDER_STATE_LABELS } from './orderStates';

const PAGE_SIZE = ADMIN_PAGE_SIZE.default;
const COLUMNS = ['Código', 'Cliente', 'Prendas', 'Total', 'Fecha', 'Estado', 'Acciones'];

function OrdersTable({ orders, onOpen }) {
  return (
    <div className={TABLE_CLASSES.scroller}>
      <table className={`${TABLE_CLASSES.table} min-w-[720px]`}>
        <thead>
          <tr className={TABLE_CLASSES.headRow}>
            {COLUMNS.map((column) => (
              <th key={column} scope="col" className={TABLE_CLASSES.headCell}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order._id} className={TABLE_CLASSES.row}>
              <td className={`${TABLE_CLASSES.cell} font-medium text-ink`}>{order.codigo_orden}</td>
              <td className={TABLE_CLASSES.cell}>{order.cliente_id?.nombre ?? '—'}</td>
              <td className={TABLE_CLASSES.cell}>{order.items.length}</td>
              <td className={`${TABLE_CLASSES.cell} whitespace-nowrap`}>{formatPrice(order.total)}</td>
              <td className={`${TABLE_CLASSES.cell} whitespace-nowrap`}>{formatCell(order.createdAt, 'fecha')}</td>
              <td className={TABLE_CLASSES.cell}>
                <span className={STATE_BADGE_CLASS}>{ORDER_STATE_LABELS[order.estado_flujo]}</span>
              </td>
              <td className={TABLE_CLASSES.cell}>
                <button type="button" onClick={() => onOpen(order)} aria-label={`Ver pedido ${order.codigo_orden}`} className={TABLE_CLASSES.action}>
                  Ver detalle
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Pedidos del panel (RF-18): lista paginada, filtro por estado, detalle y cambio de estado. */
export default function Orders() {
  const [query, setQuery] = useState({ estado: '', pagina: 1 });
  const [selected, setSelected] = useState(null);
  const orders = useAsync(() => adminOrders.list({ ...query, limite: PAGE_SIZE }), [query]);
  const closeDetail = useCallback(() => setSelected(null), []);

  const stateOptions = [{ value: '', label: 'Todos' }, ...ORDER_STATES.map((state) => ({ value: state, label: ORDER_STATE_LABELS[state] }))]
    .map((option) => ({ ...option, checked: option.value === query.estado }));

  function handleChanged() {
    closeDetail();
    orders.reload();
  }

  const filter = (
    <Dropdown
      label={ORDER_STATE_LABELS[query.estado] ?? 'Estado'}
      legend="Filtrar por estado"
      type="radio"
      options={stateOptions}
      onSelect={(estado) => setQuery({ estado, pagina: 1 })}
    />
  );

  return (
    <div className="flex flex-col lg:px-8">
      <header className="mb-8">
        <h1 className="mt-1.5 font-heading text-4xl text-ink">Pedidos</h1>
        <p className="mt-1.5 text-sm text-strong">Revisa los pedidos de la tienda y actualiza su estado.</p>
      </header>

      <Panel title="Pedidos" description="Del más reciente al más antiguo." actions={filter}>
        {orders.status === 'error' && (
          <RetryAlert message={`No se pudieron cargar los pedidos: ${orders.error.message}`} onRetry={orders.reload} className="mt-4" />
        )}
        {!orders.data && orders.status === 'loading' && <LoadingNotice>Cargando pedidos…</LoadingNotice>}
        {orders.data && !orders.data.datos.length && <EmptyNotice>No hay pedidos con este filtro.</EmptyNotice>}
        {orders.data?.datos.length > 0 && <OrdersTable orders={orders.data.datos} onOpen={setSelected} />}
        {orders.data && (
          <PageNav
            page={query.pagina}
            pageSize={PAGE_SIZE}
            total={orders.data.total}
            loading={orders.status === 'loading'}
            onChange={(pagina) => setQuery((current) => ({ ...current, pagina }))}
            noun="pedidos"
          />
        )}
      </Panel>

      <Presence when={selected}>{(order) => <OrderDetailDialog order={order} onClose={closeDetail} onChanged={handleChanged} />}</Presence>
    </div>
  );
}
