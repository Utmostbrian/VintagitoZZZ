import { DOCUMENT_TYPES } from '@vintagitozzz/database/constants';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useAsync } from '@/hooks/useAsync';
import { env } from '@/lib/env';
import { currencySymbol } from '@/lib/money';
import { adminOrders, uploadDocument } from '@/services/adminService';
import { ErrorNotice, Panel } from '../finance/Panel';
import { FIELD_CLASS, FILE_FIELD_CLASS, LABEL_CLASS } from '../formFields';
import { DOCUMENT_TYPE_LABELS } from './documentLabels';

// Mismos tipos que acepta el middleware uploadDocument del Core API (revisa además el contenido real).
const ACCEPTED_DOCUMENT_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

/** Formulario de RF-20: archivo, tipo, fecha y, opcionales, pedido vinculado y gasto (monto + categoría). */
export function UploadDocumentForm({ onUploaded }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const orders = useAsync(() => adminOrders.list(), []);

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const { archivo, ...link } = Object.fromEntries(new FormData(form));
    setBusy(true);
    setError(null);
    try {
      await uploadDocument({ file: archivo, ...link });
      form.reset();
      onUploaded();
    } catch (uploadError) {
      setError(uploadError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="Subir documento" description={`PDF, JPG o PNG de hasta ${env.docsMaxMb} MB. Con monto y categoría cuenta como gasto en Finanzas.`}>
      <form onSubmit={handleSubmit} className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <label className={`${LABEL_CLASS} sm:col-span-2 xl:col-span-3`}>
          Archivo
          <input name="archivo" type="file" required accept={ACCEPTED_DOCUMENT_TYPES.join(',')} className={FILE_FIELD_CLASS} />
        </label>
        <label className={LABEL_CLASS}>
          Tipo
          <select name="tipo" required defaultValue={DOCUMENT_TYPES[0]} className={FIELD_CLASS}>
            {DOCUMENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {DOCUMENT_TYPE_LABELS[type] ?? type}
              </option>
            ))}
          </select>
        </label>
        <label className={LABEL_CLASS}>
          Fecha del documento
          <input name="fecha_documento" type="date" className={FIELD_CLASS} />
        </label>
        <label className={LABEL_CLASS}>
          Pedido vinculado (opcional)
          <select name="pedido_id" defaultValue="" className={FIELD_CLASS}>
            <option value="">Sin pedido</option>
            {orders.data?.datos?.map((order) => (
              <option key={order._id} value={order._id}>
                {order.codigo_orden}
              </option>
            ))}
          </select>
        </label>
        <label className={LABEL_CLASS}>
          Monto del gasto ({currencySymbol}, opcional)
          <input name="monto" type="number" min="0" step="0.01" inputMode="decimal" className={FIELD_CLASS} />
        </label>
        <label className={LABEL_CLASS}>
          Categoría del gasto (opcional)
          <input name="categoria" type="text" className={FIELD_CLASS} />
        </label>
        <label className={LABEL_CLASS}>
          Notas (opcional)
          <input name="notas" type="text" className={FIELD_CLASS} />
        </label>
        <div className="flex flex-wrap items-center gap-4 sm:col-span-2 xl:col-span-3">
          <Button type="submit" size="sm" disabled={busy}>
            {busy ? 'Subiendo…' : 'Subir documento'}
          </Button>
          {orders.status === 'error' && <p className="text-xs text-strong">No se pudieron cargar los pedidos para vincular.</p>}
        </div>
      </form>
      {error && <ErrorNotice error={error} />}
    </Panel>
  );
}
