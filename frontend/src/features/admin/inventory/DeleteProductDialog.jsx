import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { WIREFRAME_DIALOG_FRAME } from '../wireframeDialog';

// Rect del diálogo en el wireframe P-10 «Eliminar producto» (lienzo de 1440 con la barra lateral).
const DELETE_FRAME = `sm:max-w-[491px] ${WIREFRAME_DIALOG_FRAME} lg:[--dialog-left:586px] lg:[--dialog-right:363px] lg:[--dialog-top:447px] lg:[--dialog-height:247px] [--radius-modal:30px]`;
const ACTION_CLASS = 'h-[49px] w-[161px] rounded-[15px]! px-0 pb-0.5 font-sans! text-[1.75rem] font-semibold';

/** Confirmación «¿Eliminar producto?» del wireframe P-10. Si `onConfirm` falla, muestra el motivo y deja reintentar. */
export function DeleteProductDialog({ product, onClose, onConfirm }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const cancelRef = useRef(null);

  // Modal enfoca el primer control, «Eliminar»: sin esto, repetir Enter sobre la papelera borra la prenda.
  useEffect(() => {
    cancelRef.current.focus();
  }, []);

  async function handleConfirm() {
    setBusy(true);
    setError(null);
    try {
      await onConfirm(product);
    } catch (confirmError) {
      setError(confirmError.message);
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={onClose} title="¿Eliminar producto?" hideClose classNames={{ frame: DELETE_FRAME }}>
      <div className="px-6 pt-6 pb-8 text-center sm:px-[41px] sm:pt-[18px] sm:pb-[28px]">
        <p aria-hidden="true" className="font-heading text-4xl leading-none">
          ¿Eliminar producto?
        </p>
        <p className="mx-auto mt-4 max-w-[410px] text-2xl leading-[31px] sm:mt-[18px]">
          Esta acción es permanente. Una vez eliminado, no podrás restaurarlo.
        </p>
        {error && (
          <p role="alert" className="mt-3 font-semibold">
            {error}
          </p>
        )}
        <div className="mt-[30px] flex flex-col items-center gap-4 sm:-mr-[7px] sm:flex-row sm:justify-between">
          <Button disabled={busy} onClick={handleConfirm} className={ACTION_CLASS}>
            Eliminar
          </Button>
          <Button ref={cancelRef} variant="outline" onClick={onClose} className={ACTION_CLASS}>
            Cancelar
          </Button>
        </div>
      </div>
    </Modal>
  );
}
