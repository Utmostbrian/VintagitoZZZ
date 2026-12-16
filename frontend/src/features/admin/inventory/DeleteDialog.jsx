import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { WIREFRAME_DIALOG_FRAME } from '../wireframeDialog';

// Rect del diálogo en el wireframe P-10 «Eliminar producto» (lienzo de 1440 con la barra lateral).
const DELETE_FRAME = `sm:max-w-[491px] ${WIREFRAME_DIALOG_FRAME} lg:[--dialog-left:586px] lg:[--dialog-right:363px] lg:[--dialog-height:247px] [--radius-modal:30px]`;
const ACTION_CLASS = 'h-[49px] w-[161px] px-0 pb-0.5 font-sans! text-[1.75rem] font-semibold';

/**
 * Confirmación de borrado del wireframe P-10 («¿Eliminar producto?»), reutilizada para avanzar un pedido desde Inventario
 * con otros rótulos. Si `onConfirm` falla, muestra el motivo y deja reintentar.
 */
export function DeleteDialog({ item, title, message, confirmLabel = 'Eliminar', dismissLabel = 'Cancelar', onClose, onConfirm }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const cancelRef = useRef(null);

  // Modal enfoca el primer control, el que confirma: sin esto, repetir Enter sobre la papelera borra el elemento.
  useEffect(() => {
    cancelRef.current.focus();
  }, []);

  async function handleConfirm() {
    setBusy(true);
    setError(null);
    try {
      await onConfirm(item);
    } catch (confirmError) {
      setError(confirmError.message);
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={title} hideClose classNames={{ frame: DELETE_FRAME }}>
      <div className="px-6 pt-6 pb-8 text-center sm:px-[41px] sm:pt-[18px] sm:pb-[28px]">
        <p aria-hidden="true" className="font-heading text-4xl leading-none">
          {title}
        </p>
        <p className="mx-auto mt-4 max-w-[410px] text-2xl leading-[31px] sm:mt-[18px]">
          {message}
        </p>
        {error && (
          <p role="alert" className="mt-3 font-semibold">
            {error}
          </p>
        )}
        <div className="mt-[30px] flex flex-col items-center gap-4 sm:-mr-[7px] sm:flex-row sm:justify-between">
          <Button disabled={busy} onClick={handleConfirm} className={ACTION_CLASS}>
            {confirmLabel}
          </Button>
          <Button ref={cancelRef} variant="outline" onClick={onClose} className={ACTION_CLASS}>
            {dismissLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
