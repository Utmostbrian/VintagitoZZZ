import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAsync } from '@/hooks/useAsync';
import { formatPrice } from '@/lib/money';
import { adminCustomers } from '@/services/adminService';
import { SEGMENT_LABELS, statusLabel } from './labels';
import { ErrorNotice } from './Panel';
import { formatDate } from './reportFormat';

const describeOrigin = (utm) => [utm?.source, utm?.medium, utm?.campaign].filter(Boolean).join(' / ') || 'Directo';

function CustomerDetails({ customer }) {
  const facts = [
    ['Segmento', SEGMENT_LABELS[customer.segmento] ?? customer.segmento],
    ['Origen', describeOrigin(customer.origen_utm)],
    ['Compras', customer.compras],
    ['Total comprado', formatPrice(customer.total_comprado)],
  ];
  return (
    <div className="space-y-6">
      <dl className="grid gap-4 sm:grid-cols-2">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs uppercase text-line">{label}</dt>
            <dd className="mt-1 text-ink">{value}</dd>
          </div>
        ))}
      </dl>
      <div>
        <h3 className="font-semibold text-ink">Pedidos</h3>
        <ul className="mt-2 divide-y divide-receipt text-sm">
          {customer.pedidos.map((order) => (
            <li key={order.codigo_orden} className="flex flex-wrap justify-between gap-2 py-2">
              <span className="font-medium text-ink">{order.codigo_orden}</span>
              <span>{formatDate(order.createdAt)}</span>
              <span>{statusLabel(order.estado_flujo)}</span>
              <span>{formatPrice(order.total)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Ficha del cliente (RF-19): pedidos, origen UTM y segmento; el teléfono no viaja al panel. */
export function CustomerCard({ customer, onClose }) {
  const details = useAsync(() => adminCustomers.get(customer._id), [customer._id]);
  return (
    <Modal open onClose={onClose} title={customer.nombre} size="md">
      <div className="px-6 pt-4 pb-8 sm:px-10">
        {details.status === 'loading' && <Skeleton className="h-40 rounded-(--radius-panel)" />}
        {details.status === 'error' && <ErrorNotice error={details.error} onRetry={details.reload} />}
        {details.status === 'success' && <CustomerDetails customer={details.data} />}
      </div>
    </Modal>
  );
}
