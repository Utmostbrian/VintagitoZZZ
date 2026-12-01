import { useState } from 'react';
import { ORDER_TRANSITIONS } from '@vintagitozzz/database/constants';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { formatPrice } from '@/lib/money';
import { adminOrders } from '@/services/adminService';
import { DetailList } from '../DetailList';
import { formatCell } from '../finance/reportFormat';
import { DETAIL_DIALOG_CLASSES, TABLE_CLASSES } from '../panelStyles';
import { ORDER_STATE_LABELS } from './orderStates';

function ItemsTable({ items }) {
  return (
    <div className={TABLE_CLASSES.scroller}>
      <table className={`${TABLE_CLASSES.table} min-w-[420px]`}>
        <thead>
          <tr className={TABLE_CLASSES.headRow}>
            <th scope="col" className={TABLE_CLASSES.headCell}>Prenda</th>
            <th scope="col" className={TABLE_CLASSES.headCell}>Talla</th>
            <th scope="col" className={TABLE_CLASSES.headCell}>Precio</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, index) => (
            <tr key={item.sku ?? index} className={TABLE_CLASSES.row}>
              <td className={TABLE_CLASSES.cell}>
                <p className="font-medium text-ink">{item.titulo}</p>
                {item.sku && <p className="text-[10px] text-muted">{item.sku}</p>}
              </td>
              <td className={TABLE_CLASSES.cell}>{item.talla ?? '—'}</td>
              <td className={`${TABLE_CLASSES.cell} whitespace-nowrap`}>{formatPrice(item.precio_unitario)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Detalle de un pedido con los cambios de estado que admite el flujo (ORDER_TRANSITIONS); el servidor los vuelve a validar. */
export function OrderDetailDialog({ order, onClose, onChanged }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const nextStates = ORDER_TRANSITIONS[order.estado_flujo] ?? [];

  async function changeState(estado) {
    setBusy(true);
    setError(null);
    try {
      await adminOrders.update(order.codigo_orden, { estado });
      onChanged();
    } catch (changeError) {
      setError(changeError.message);
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={`Pedido ${order.codigo_orden}`} className="px-6 pt-6 pb-8" classNames={DETAIL_DIALOG_CLASSES}>
      <div className="mt-4 space-y-6">
        <DetailList
          rows={[
            ['Cliente', order.cliente_id?.nombre],
            ['Teléfono', order.cliente_id?.telefono],
            ['Fecha', formatCell(order.createdAt, 'fecha')],
            ['Estado', ORDER_STATE_LABELS[order.estado_flujo]],
            ['Total', formatPrice(order.total)],
          ]}
        />
        <section aria-labelledby="pedido-prendas">
          <h3 id="pedido-prendas" className="text-base font-semibold text-ink">
            Prendas
          </h3>
          <ItemsTable items={order.items} />
        </section>
        {nextStates.length > 0 && (
          <section aria-labelledby="pedido-estado">
            <h3 id="pedido-estado" className="text-base font-semibold text-ink">
              Cambiar estado
            </h3>
            {error && (
              <p role="alert" className="mt-2 text-sm font-semibold text-ink">
                {error}
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-3">
              {nextStates.map((state) => (
                <Button key={state} size="sm" variant={state === 'cancelado' ? 'outline' : 'primary'} disabled={busy} onClick={() => changeState(state)}>
                  Marcar como {ORDER_STATE_LABELS[state].toLowerCase()}
                </Button>
              ))}
            </div>
          </section>
        )}
      </div>
    </Modal>
  );
}
