import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useAsync } from '@/hooks/useAsync';
import { env } from '@/lib/env';
import { formatPrice } from '@/lib/money';
import { adminDocuments, getDocumentDownloadUrl, uploadDocument } from '@/services/adminService';
import { SelectField, TextField } from './fields';
import { toOptions } from './labels';
import { EmptyNotice, ErrorNotice, Panel } from './Panel';
import { formatDate } from './reportFormat';

/** Tipos de TRD 3 («documents»); el servidor vuelve a validarlos. */
const DOCUMENT_TYPE_LABELS = {
  comprobante_pago: 'Comprobante de pago',
  recibo_compra: 'Recibo de compra',
  factura: 'Factura',
  otro: 'Otro',
};
// Se valida antes de subir para no enviar megas que el servidor rechazaría (TRD 4.7); el servidor repite el control.
const ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const BYTES_PER_MB = 1024 * 1024;
const UPLOAD_FIELDS = ['tipo', 'codigo_orden', 'monto', 'categoria', 'fecha_documento', 'notas'];

function validateFile(file) {
  if (!file?.size) return 'Elige un archivo';
  if (file.size > env.docsMaxMb * BYTES_PER_MB) return `El archivo supera ${env.docsMaxMb} MB`;
  if (!ALLOWED_MIME_TYPES.includes(file.type)) return 'Solo se admiten PDF, JPEG o PNG';
  return null;
}

function UploadForm({ onUploaded }) {
  const { notify } = useToast();
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const file = form.elements.archivo.files[0];
    const invalid = validateFile(file);
    setError(invalid);
    if (invalid) return;
    setSending(true);
    try {
      await uploadDocument({ file, ...Object.fromEntries(UPLOAD_FIELDS.map((field) => [field, form.elements[field].value.trim()])) });
      form.reset();
      notify('Documento subido');
      onUploaded();
    } catch (uploadError) {
      setError(uploadError.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <form aria-label="Subir documento" onSubmit={submit} className="rounded-(--radius-panel) border border-receipt p-4">
      <h3 className="font-semibold text-ink">Subir documento</h3>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <TextField label="Archivo" name="archivo" type="file" accept={ALLOWED_MIME_TYPES.join(',')} className="lg:col-span-2" />
        <SelectField label="Tipo de documento" name="tipo" required defaultValue="" emptyLabel="Elige un tipo" options={toOptions(DOCUMENT_TYPE_LABELS)} />
        <TextField label="Fecha del documento" name="fecha_documento" type="date" />
        <TextField label="Pedido vinculado" name="codigo_orden" placeholder="ORD-2026-001" />
        <TextField label="Monto" name="monto" inputMode="decimal" />
        <TextField label="Categoría" name="categoria" />
        <TextField label="Notas" name="notas" />
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-ink">
          {error}
        </p>
      )}
      <Button type="submit" size="sm" className="mt-4" disabled={sending}>
        Subir
      </Button>
    </form>
  );
}

function DocumentItem({ document, onDownload, onRemove }) {
  const details = [
    DOCUMENT_TYPE_LABELS[document.tipo] ?? document.tipo,
    formatDate(document.fecha_documento),
    document.codigo_orden,
    document.monto ? formatPrice(document.monto) : null,
    document.categoria,
  ].filter(Boolean);
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div>
        <h3 className="font-medium text-ink">{document.nombre_original}</h3>
        <p className="text-xs text-line">{details.join(' · ')}</p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" aria-label={`Descargar ${document.nombre_original}`} onClick={() => onDownload(document)}>
          Descargar
        </Button>
        <Button variant="outline" size="sm" aria-label={`Eliminar ${document.nombre_original}`} onClick={() => onRemove(document)}>
          Eliminar
        </Button>
      </div>
    </li>
  );
}

/** Biblioteca de comprobantes, recibos y facturas (RF-20) con URL firmada de corta duración. */
export function DocumentsLibrary() {
  const { notify } = useToast();
  const [filters, setFilters] = useState({ tipo: '', pedido: '', desde: '', hasta: '' });
  const documents = useAsync(() => adminDocuments.list(filters), [filters]);
  const setFilter = (key) => (event) => setFilters((current) => ({ ...current, [key]: event.target.value.trim() }));

  // La pestaña se abre dentro del clic (si no, el navegador la bloquea) y sin opener para que no controle el panel.
  const download = async (document) => {
    const tab = window.open('', '_blank');
    if (!tab) return notify('Permite las ventanas emergentes para descargar el documento');
    tab.opener = null;
    try {
      tab.location = (await getDocumentDownloadUrl(document._id)).url;
    } catch (error) {
      tab.close();
      notify(error.message);
    }
  };

  const remove = async (document) => {
    if (!window.confirm(`¿Eliminar ${document.nombre_original}? No se puede deshacer.`)) return;
    try {
      await adminDocuments.remove(document._id);
      notify('Documento eliminado');
    } catch (error) {
      notify(error.message);
    }
    documents.reload();
  };

  return (
    <Panel title="Documentos" description="Guarda comprobantes, recibos y facturas vinculados a tus pedidos.">
      <UploadForm onUploaded={documents.reload} />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SelectField label="Tipo" value={filters.tipo} onChange={setFilter('tipo')} emptyLabel="Todos" options={toOptions(DOCUMENT_TYPE_LABELS)} />
        <TextField label="Pedido" value={filters.pedido} onChange={setFilter('pedido')} placeholder="ORD-2026-001" />
        <TextField label="Desde" type="date" value={filters.desde} onChange={setFilter('desde')} />
        <TextField label="Hasta" type="date" value={filters.hasta} onChange={setFilter('hasta')} />
      </div>
      <div className="mt-4" aria-busy={documents.status === 'loading'}>
        {documents.status === 'error' && <ErrorNotice error={documents.error} onRetry={documents.reload} />}
        {!documents.data && documents.status === 'loading' && <Skeleton className="h-40 rounded-(--radius-panel)" />}
        {documents.data && !documents.data.items.length && <EmptyNotice>No hay documentos con estos filtros.</EmptyNotice>}
        {documents.data?.items.length > 0 && (
          <ul aria-label="Documentos" className="divide-y divide-receipt">
            {documents.data.items.map((document) => (
              <DocumentItem key={document._id} document={document} onDownload={download} onRemove={remove} />
            ))}
          </ul>
        )}
      </div>
    </Panel>
  );
}
