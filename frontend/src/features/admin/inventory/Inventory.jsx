import { useCallback, useEffect, useRef, useState } from 'react';
import { Presence } from '@/components/ui/Presence';
import { adminOrders, adminProducts, changeProductStock } from '@/services/adminService';
import { DeleteDialog } from './DeleteDialog';
import { InventorySummary } from './InventorySummary';
import { ORDER_ACTIONS, orderActionMessage } from './orderActions';
import { ProductForm } from './ProductForm';
import { ProductsPanel } from './ProductsPanel';
import { STOCK_CHANGE_DIALOGS } from './stockChange';
import { TaxonomiesRetryAlert } from './RetryAlert';
import { useProductPages } from './useProductPages';
import { useTaxonomies } from './useTaxonomies';

/**
 * Inventario del panel (P-10, RF-16, RF-17). El curador ve la misma pantalla; el servidor
 * vuelve a validar cada permiso (TRD §5).
 */
export default function Inventory() {
  const pages = useProductPages();
  const taxonomies = useTaxonomies();
  const [form, setForm] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [orderAction, setOrderAction] = useState(null);
  const [stockChange, setStockChange] = useState(null);
  const productsHeadingRef = useRef(null);
  const rowChangedRef = useRef(false);

  const closeForm = useCallback(() => setForm(null), []);
  const closeDelete = useCallback(() => setToDelete(null), []);
  const closeOrderAction = useCallback(() => setOrderAction(null), []);
  const closeStockChange = useCallback(() => setStockChange(null), []);

  function handleSaved() {
    closeForm();
    pages.reload();
  }

  // Un error sube al diálogo, que lo muestra y deja reintentar.
  async function handleDelete(product) {
    await adminProducts.remove(product._id);
    rowChangedRef.current = true;
    closeDelete();
    pages.reloadAfterDelete();
  }

  // Un 409 (otro admin ya lo cambió, reserva vencida) sube al diálogo; la lista se recarga igual para mostrar el estado real.
  async function changeRow(request, closeDialog) {
    try {
      await request();
      rowChangedRef.current = true;
      closeDialog();
    } finally {
      pages.reload();
    }
  }

  const handleOrderAction = ({ product, target }) =>
    changeRow(() => adminOrders.update(product.pedido.codigo_orden, { estado: target }), closeOrderAction);

  const handleStockChange = ({ product, target }) => changeRow(() => changeProductStock(product._id, target), closeStockChange);

  // Modal devuelve el foco al botón que lo abrió, que desaparece con la recarga: pasa al título de la tabla.
  useEffect(() => {
    if (toDelete || orderAction || stockChange || !rowChangedRef.current) return;
    rowChangedRef.current = false;
    productsHeadingRef.current?.focus();
  }, [toDelete, orderAction, stockChange]);

  return (
    <div className="space-y-6 px-4 py-8 sm:px-8 lg:space-y-0 lg:py-0">
      <header className="lg:h-[88px] lg:pt-1.5">
        <h1 className="font-heading text-3xl text-ink lg:text-4xl">Inventario</h1>
        <p className="mt-1 text-sm text-strong lg:mt-1.5">Gestiona tus productos y controla su disponibilidad.</p>
      </header>

      {pages.data && <InventorySummary summary={pages.data.resumen} />}
      {!pages.data && pages.status === 'loading' && <p role="status">Cargando inventario…</p>}

      {taxonomies.status === 'error' && <TaxonomiesRetryAlert taxonomies={taxonomies} />}

      {taxonomies.loaded && (
        <>
          <ProductsPanel
            pages={pages}
            taxonomies={taxonomies.loaded}
            headingRef={productsHeadingRef}
            onAdd={() => setForm({ product: null })}
            onEdit={(product) => setForm({ product })}
            onDelete={setToDelete}
            onOrderAction={setOrderAction}
            changingStockId={stockChange?.product._id}
            onStockChange={setStockChange}
          />
          <Presence when={form}>
            {(openForm) => (
              <ProductForm
                product={openForm.product}
                taxonomies={taxonomies.loaded}
                onClose={closeForm}
                onSaved={handleSaved}
                onCollectionCreated={taxonomies.reload}
              />
            )}
          </Presence>
        </>
      )}
      <Presence when={toDelete}>{(product) => (
          <DeleteDialog
            item={product}
            title="¿Eliminar producto?"
            message="Esta acción es permanente. Una vez eliminado, no podrás restaurarlo."
            onClose={closeDelete}
            onConfirm={handleDelete}
          />
        )}</Presence>
      <Presence when={orderAction}>{(action) => (
          <DeleteDialog
            item={action}
            title={ORDER_ACTIONS[action.target].title}
            message={orderActionMessage(action.product.pedido, action.target)}
            confirmLabel="Confirmar"
            dismissLabel="Volver"
            onClose={closeOrderAction}
            onConfirm={handleOrderAction}
          />
        )}</Presence>
      <Presence when={stockChange}>{(change) => (
          <DeleteDialog
            item={change}
            title={STOCK_CHANGE_DIALOGS[change.target].title}
            message={STOCK_CHANGE_DIALOGS[change.target].message(change.product)}
            confirmLabel="Confirmar"
            dismissLabel="Volver"
            onClose={closeStockChange}
            onConfirm={handleStockChange}
          />
        )}</Presence>
    </div>
  );
}
