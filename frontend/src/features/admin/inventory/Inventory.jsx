import { useCallback, useState } from 'react';
import { adminProducts } from '@/services/adminService';
import { DeleteProductDialog } from './DeleteProductDialog';
import { InventorySummary } from './InventorySummary';
import { ProductForm } from './ProductForm';
import { ProductsPanel } from './ProductsPanel';
import { RetryAlert } from './RetryAlert';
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

  const closeForm = useCallback(() => setForm(null), []);
  const closeDelete = useCallback(() => setToDelete(null), []);

  function handleSaved() {
    closeForm();
    pages.reload();
  }

  // Un error sube al diálogo, que lo muestra y deja reintentar.
  async function handleDelete(product) {
    await adminProducts.remove(product._id);
    closeDelete();
    pages.reloadAfterDelete();
  }

  return (
    <div className="space-y-6 px-4 py-8 sm:px-8 lg:-mx-6 lg:space-y-0 lg:p-0">
      <header className="lg:h-[88px]">
        <h1 className="font-heading text-3xl text-ink lg:text-4xl">Inventario</h1>
        <p className="mt-1 text-sm text-strong">Gestiona tus productos y controla su disponibilidad.</p>
      </header>

      {pages.data ? <InventorySummary summary={pages.data.resumen} /> : <p role="status">Cargando inventario…</p>}

      {taxonomies.status === 'error' && (
        <RetryAlert message={`No se pudieron cargar las categorías: ${taxonomies.error.message}`} onRetry={taxonomies.reload} />
      )}

      {taxonomies.loaded && (
        <>
          <ProductsPanel
            pages={pages}
            taxonomies={taxonomies.loaded}
            onAdd={() => setForm({ product: null })}
            onEdit={(product) => setForm({ product })}
            onDelete={setToDelete}
          />
          {form && (
            <ProductForm
              product={form.product}
              taxonomies={taxonomies.loaded}
              onClose={closeForm}
              onSaved={handleSaved}
              onCollectionCreated={taxonomies.reload}
            />
          )}
        </>
      )}
      {toDelete && <DeleteProductDialog product={toDelete} onClose={closeDelete} onConfirm={handleDelete} />}
    </div>
  );
}
