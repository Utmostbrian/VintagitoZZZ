import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { ROLES, useAuth } from '@/context/AuthContext';
import { useAsync } from '@/hooks/useAsync';
import { adminCollections, adminGarmentTypes, adminProducts, adminStyles } from '@/services/adminService';
import { ADD_PRODUCT_PARAM } from './addProductParam';
import { DeleteProductDialog } from './DeleteProductDialog';
import { ForecastView } from './ForecastView';
import { InventorySummary } from './InventorySummary';
import { ProductForm } from './ProductForm';
import { ProductsPanel } from './ProductsPanel';
import { RetryAlert } from './RetryAlert';
import { TaxonomyManager } from './TaxonomyManager';
import { useProductPages } from './useProductPages';

const loadTaxonomies = () =>
  Promise.all([adminGarmentTypes.list(), adminCollections.list(), adminStyles.list()]).then(([types, collections, styles]) => ({
    types,
    collections,
    styles,
  }));

/**
 * Inventario del panel (P-10, RF-16, RF-17, RF-23). El curador ve la misma pantalla sin costo ni
 * predicción (TRD §5); el servidor vuelve a validar cada permiso.
 */
export default function Inventory() {
  const { user } = useAuth();
  const { notify } = useToast();
  const isAdmin = user?.rol === ROLES.admin;
  const pages = useProductPages();
  const taxonomies = useAsync(loadTaxonomies, []);
  // Una recarga fallida deja `data` en null: se conserva la última carga buena para no desmontar
  // el formulario abierto y perder su borrador.
  const [loadedTaxonomies, setLoadedTaxonomies] = useState(null);
  if (taxonomies.data && taxonomies.data !== loadedTaxonomies) setLoadedTaxonomies(taxonomies.data);
  const [searchParams, setSearchParams] = useSearchParams();
  const [form, setForm] = useState(() => (searchParams.has(ADD_PRODUCT_PARAM) ? { product: null } : null));
  const [toDelete, setToDelete] = useState(null);

  const closeForm = useCallback(() => {
    setForm(null);
    setSearchParams((params) => {
      params.delete(ADD_PRODUCT_PARAM);
      return params;
    }, { replace: true });
  }, [setSearchParams]);
  const closeDelete = useCallback(() => setToDelete(null), []);

  function handleSaved(product) {
    notify(`${product.titulo} guardada.`);
    closeForm();
    pages.reload();
  }

  async function handleDelete(product) {
    try {
      await adminProducts.remove(product._id);
      notify(`${product.titulo} eliminada.`);
      pages.reloadAfterDelete();
    } catch (error) {
      notify(error.message);
    }
    closeDelete();
  }

  return (
    <div className="space-y-6 px-4 py-8 sm:px-8">
      <header>
        <h1 className="font-heading text-3xl text-ink">Inventario</h1>
        <p className="mt-1 text-strong">Gestiona tus productos y controla su disponibilidad.</p>
      </header>

      {pages.data ? <InventorySummary summary={pages.data.resumen} /> : <Skeleton className="h-64 w-full rounded-(--radius-panel)" />}

      {taxonomies.status === 'error' && (
        <RetryAlert message={`No se pudieron cargar las categorías: ${taxonomies.error.message}`} onRetry={taxonomies.reload} />
      )}

      {loadedTaxonomies && (
        <>
          <ProductsPanel
            pages={pages}
            taxonomies={loadedTaxonomies}
            onAdd={() => setForm({ product: null })}
            onEdit={(product) => setForm({ product })}
            onDelete={setToDelete}
          />
          {isAdmin && <ForecastView taxonomies={loadedTaxonomies} />}
          <TaxonomyManager taxonomies={loadedTaxonomies} onChanged={taxonomies.reload} />
          {form && (
            <ProductForm
              product={form.product}
              taxonomies={loadedTaxonomies}
              canSeeCost={isAdmin}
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
