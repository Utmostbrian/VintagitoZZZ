import { FORM_PAW, ProductForm } from './ProductForm';
import { TaxonomiesRetryAlert } from './RetryAlert';
import { useTaxonomies } from './useTaxonomies';

// Posición del diálogo en el wireframe 01 · Añadir producto: el mismo formulario, centrado sobre Inicio.
const HOME_FRAME = `sm:max-w-[849px] xl:translate-x-[91.5px] ${FORM_PAW}`;

/** Alta de prenda abierta desde los accesos rápidos de Inicio (RF-16), sin salir de la página. */
export function AddProductDialog({ onClose }) {
  const taxonomies = useTaxonomies();
  if (taxonomies.status === 'error') {
    return <TaxonomiesRetryAlert taxonomies={taxonomies} className="mt-4" />;
  }
  if (!taxonomies.loaded) return null;
  return (
    <ProductForm
      product={null}
      taxonomies={taxonomies.loaded}
      frameClassName={HOME_FRAME}
      onClose={onClose}
      onSaved={onClose}
      onCollectionCreated={taxonomies.reload}
    />
  );
}
