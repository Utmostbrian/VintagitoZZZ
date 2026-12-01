import { Modal } from '@/components/ui/Modal';
import { useAsync } from '@/hooks/useAsync';
import { formatPrice } from '@/lib/money';
import { adminCustomers } from '@/services/adminService';
import { DetailList } from '../DetailList';
import { EmptyNotice, ErrorNotice, LoadingNotice } from '../finance/Panel';
import { formatCell } from '../finance/reportFormat';
import { ORDER_STATE_LABELS } from '../orders/orderStates';
import { DETAIL_DIALOG_CLASSES, STATE_BADGE_CLASS, TABLE_CLASSES } from '../panelStyles';
import { CUSTOMER_SEGMENT_LABELS } from './customerSegments';

function OrderHistory({ orders }) {
  if (!orders.length) return <EmptyNotice>Este cliente todavía no tiene pedidos.</EmptyNotice>;
  return (
    <div className={TABLE_CLASSES.scroller}>
      <table className={`${TABLE_CLASSES.table} min-w-[480px]`}>
        <thead>
          <tr className={TABLE_CLASSES.headRow}>
            <th scope="col" className={TABLE_CLASSES.headCell}>Código</th>
            <th scope="col" className={TABLE_CLASSES.headCell}>Fecha</th>
            <th scope="col" className={TABLE_CLASSES.headCell}>Prendas</th>
            <th scope="col" className={TABLE_CLASSES.headCell}>Total</th>
            <th scope="col" className={TABLE_CLASSES.headCell}>Estado</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order._id} className={TABLE_CLASSES.row}>
              <td className={`${TABLE_CLASSES.cell} font-medium text-ink`}>{order.codigo_orden}</td>
              <td className={`${TABLE_CLASSES.cell} whitespace-nowrap`}>{formatCell(order.createdAt, 'fecha')}</td>
              <td className={TABLE_CLASSES.cell}>{order.items.length}</td>
              <td className={`${TABLE_CLASSES.cell} whitespace-nowrap`}>{formatPrice(order.total)}</td>
              <td className={TABLE_CLASSES.cell}>
                <span className={STATE_BADGE_CLASS}>{ORDER_STATE_LABELS[order.estado_flujo]}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Ficha del cliente (GET /api/admin/clientes/:id): datos de contacto, consentimiento e historial de pedidos. */
export function CustomerDetailDialog({ customerId, onClose }) {
  const customer = useAsync(() => adminCustomers.get(customerId), [customerId]);
  const data = customer.status === 'success' ? customer.data : null;

  return (
    <Modal open onClose={onClose} title={data?.nombre ?? 'Ficha del cliente'} className="px-6 pt-6 pb-8" classNames={DETAIL_DIALOG_CLASSES}>
      {customer.status === 'loading' && <LoadingNotice>Cargando ficha…</LoadingNotice>}
      {customer.status === 'error' && <ErrorNotice error={customer.error} />}
      {data && (
        <div className="mt-4 space-y-6">
          <DetailList
            rows={[
              ['Teléfono', data.telefono],
              ['Segmento', CUSTOMER_SEGMENT_LABELS[data.segmento]],
              ['Cliente desde', formatCell(data.createdAt, 'fecha')],
              ['Consentimiento de datos', data.consentimiento?.aceptado ? formatCell(data.consentimiento.fecha, 'fecha') : 'No'],
              ['Notas', data.notas],
            ]}
          />
          <section aria-labelledby="cliente-pedidos">
            <h3 id="cliente-pedidos" className="text-base font-semibold text-ink">
              Historial de pedidos
            </h3>
            <OrderHistory orders={data.pedidos} />
          </section>
        </div>
      )}
    </Modal>
  );
}
