import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';

/** Confirmación «¿Eliminar producto?» del wireframe P-10. `onConfirm` hace el borrado y avisa. */
export function DeleteProductDialog({ product, onClose, onConfirm }) {
  const [busy, setBusy] = useState(false);

  async function handleConfirm() {
    setBusy(true);
    await onConfirm(product);
    setBusy(false);
  }

  return (
    <Modal open onClose={onClose} title="¿Eliminar producto?" hideTitle size="sm" className="sm:max-w-[490px]">
      <div className="px-6 pt-16 pb-8 text-center sm:px-8 sm:pt-8">
        <p aria-hidden="true" className="font-heading text-[2rem]">
          ¿Eliminar producto?
        </p>
        <p className="mt-4 text-2xl">
          Esta acción es permanente. Una vez eliminado, no podrás restaurarlo.
        </p>
        <p className="mt-2 text-muted">
          {product.titulo} · {product.sku}
        </p>
        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:justify-between">
          <Button size="lg" disabled={busy} onClick={handleConfirm} className="rounded-(--radius-panel)!">
            Eliminar
          </Button>
          <Button size="lg" variant="outline" onClick={onClose} className="rounded-(--radius-panel)!">
            Cancelar
          </Button>
        </div>
      </div>
    </Modal>
  );
}
