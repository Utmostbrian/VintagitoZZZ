import { useCallback, useState } from 'react';
import { ADMIN_PAGE_SIZE } from '@vintagitozzz/database/constants';
import { Presence } from '@/components/ui/Presence';
import { useAsync } from '@/hooks/useAsync';
import { adminCustomers } from '@/services/adminService';
import { EmptyNotice, LoadingNotice, Panel } from '../finance/Panel';
import { formatCell } from '../finance/reportFormat';
import { RetryAlert } from '../inventory/RetryAlert';
import { STATE_BADGE_CLASS, TABLE_CLASSES } from '../panelStyles';
import { PageNav } from '../PageNav';
import { CustomerDetailDialog } from './CustomerDetailDialog';
import { CUSTOMER_SEGMENT_LABELS } from './customerSegments';

const PAGE_SIZE = ADMIN_PAGE_SIZE.default;
const COLUMNS = ['Nombre', 'Teléfono', 'Segmento', 'Cliente desde', 'Acciones'];

function CustomersTable({ customers, onOpen }) {
  return (
    <div className={TABLE_CLASSES.scroller}>
      <table className={`${TABLE_CLASSES.table} min-w-[600px]`}>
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
          {customers.map((customer) => (
            <tr key={customer._id} className={TABLE_CLASSES.row}>
              <td className={`${TABLE_CLASSES.cell} font-medium text-ink`}>{customer.nombre}</td>
              <td className={`${TABLE_CLASSES.cell} whitespace-nowrap`}>{customer.telefono}</td>
              <td className={TABLE_CLASSES.cell}>
                <span className={STATE_BADGE_CLASS}>{CUSTOMER_SEGMENT_LABELS[customer.segmento]}</span>
              </td>
              <td className={`${TABLE_CLASSES.cell} whitespace-nowrap`}>{formatCell(customer.createdAt, 'fecha')}</td>
              <td className={TABLE_CLASSES.cell}>
                <button type="button" onClick={() => onOpen(customer._id)} aria-label={`Ver ficha de ${customer.nombre}`} className={TABLE_CLASSES.action}>
                  Ver ficha
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Clientes del panel (RF-19): lista paginada y ficha con el historial de pedidos. */
export default function Customers() {
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);
  const customers = useAsync(() => adminCustomers.list({ pagina: page, limite: PAGE_SIZE }), [page]);
  const closeDetail = useCallback(() => setSelectedId(null), []);

  return (
    <div className="flex flex-col lg:px-8">
      <header className="mb-8">
        <h1 className="mt-1.5 font-heading text-4xl text-ink">Clientes</h1>
        <p className="mt-1.5 text-sm text-strong">Consulta a tus clientes y su historial de pedidos.</p>
      </header>

      <Panel title="Clientes" description="Ordenados por última actividad.">
        {customers.status === 'error' && (
          <RetryAlert message={`No se pudieron cargar los clientes: ${customers.error.message}`} onRetry={customers.reload} className="mt-4" />
        )}
        {!customers.data && customers.status === 'loading' && <LoadingNotice>Cargando clientes…</LoadingNotice>}
        {customers.data && !customers.data.clientes.length && <EmptyNotice>Todavía no hay clientes.</EmptyNotice>}
        {customers.data?.clientes.length > 0 && <CustomersTable customers={customers.data.clientes} onOpen={setSelectedId} />}
        {customers.data && (
          <PageNav
            page={page}
            pageSize={PAGE_SIZE}
            total={customers.data.total}
            loading={customers.status === 'loading'}
            onChange={setPage}
            noun="clientes"
          />
        )}
      </Panel>

      <Presence when={selectedId}>{(customerId) => <CustomerDetailDialog customerId={customerId} onClose={closeDetail} />}</Presence>
    </div>
  );
}
