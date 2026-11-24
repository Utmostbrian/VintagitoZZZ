import { WIREFRAME_DIALOG_FRAME } from '../wireframeDialog';
import { FORM_PAW, ProductForm } from './ProductForm';
import { TaxonomiesRetryAlert } from './RetryAlert';
import { useTaxonomies } from './useTaxonomies';

// Rect del diálogo en el wireframe 01 · Añadir producto: el mismo formulario, sobre Inicio.
const HOME_FRAME = `sm:max-w-[849px] ${WIREFRAME_DIALOG_FRAME} lg:[--dialog-left:387px] lg:[--dialog-right:204px] lg:[--dialog-top:434px] lg:[--dialog-height:780px] ${FORM_PAW}`;

/** Alta de prenda abierta desde los accesos rápidos de Inicio (RF-16), sin salir de la página. */
export function AddProductDialog({ onClose, onSaved }) {
  const taxonomies = useTaxonomies();
  const retryAlert = taxonomies.status === 'error' && <TaxonomiesRetryAlert taxonomies={taxonomies} className="mt-4" />;
  if (!taxonomies.loaded) return retryAlert || <p role="status" className="mt-4">Cargando categorías…</p>;
  // Una recarga fallida no desmonta el formulario abierto: se perderían el borrador y las fotos ya subidas.
  return (
    <>
      {retryAlert}
      <ProductForm
        product={null}
        taxonomies={taxonomies.loaded}
        frameClassName={HOME_FRAME}
        onClose={onClose}
        onSaved={onSaved}
        onCollectionCreated={taxonomies.reload}
      />
    </>
  );
}
