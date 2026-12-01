import { useCallback, useState } from 'react';
import { Presence } from '@/components/ui/Presence';
import { useAsync } from '@/hooks/useAsync';
import { adminDocuments, getDocumentDownloadUrl } from '@/services/adminService';
import { EmptyNotice, ErrorNotice, LoadingNotice, Panel } from '../finance/Panel';
import { formatCell } from '../finance/reportFormat';
import { DeleteDialog } from '../inventory/DeleteDialog';
import { RetryAlert } from '../inventory/RetryAlert';
import { DOCUMENT_TYPE_LABELS } from './documentLabels';
import { ImportSalesPanel } from '../finance/ImportSalesPanel';
import { UploadDocumentForm } from './UploadDocumentForm';

const ACTION_CLASS = 'min-h-11 px-2 text-xs font-medium text-ink underline disabled:opacity-50';

function DocumentRow({ document, onDownload, onDelete }) {
  return (
    <tr className="border-b border-field last:border-0">
      <td className="py-2 pr-4 whitespace-nowrap">{formatCell(document.fecha_documento, 'fecha')}</td>
      <td className="py-2 pr-4">{DOCUMENT_TYPE_LABELS[document.tipo] ?? document.tipo}</td>
      <td className="py-2 pr-4">{document.pedido_id?.codigo_orden ?? '—'}</td>
      <td className="py-2 pr-4 whitespace-nowrap">{formatCell(document.monto, 'moneda')}</td>
      <td className="py-2 pr-4">{document.categoria ?? '—'}</td>
      <td className="py-2 pr-4">{document.notas || '—'}</td>
      <td className="py-2 whitespace-nowrap text-right">
        <button type="button" onClick={() => onDownload(document)} className={ACTION_CLASS}>
          Descargar
        </button>
        <button type="button" onClick={() => onDelete(document)} className={ACTION_CLASS}>
          Eliminar
        </button>
      </td>
    </tr>
  );
}

function DocumentsTable({ documents, onDownload, onDelete }) {
  if (!documents.length) return <EmptyNotice>Todavía no hay documentos subidos.</EmptyNotice>;
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-xs text-ink">
        <caption className="sr-only">Documentos del negocio</caption>
        <thead className="bg-canvas text-[10px] font-semibold uppercase text-strong">
          <tr>
            {['Fecha', 'Tipo', 'Pedido', 'Monto', 'Categoría', 'Notas'].map((label) => (
              <th key={label} scope="col" className="py-2.5 pr-4 first:pl-2 font-semibold">
                {label}
              </th>
            ))}
            <th scope="col" className="py-2.5">
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {documents.map((document) => (
            <DocumentRow key={document._id} document={document} onDownload={onDownload} onDelete={onDelete} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Documentos del negocio (RF-20): comprobantes, recibos y facturas privados con descarga por URL firmada. */
export default function Documents() {
  const documents = useAsync(() => adminDocuments.list(), []);
  const [toDelete, setToDelete] = useState(null);
  const [actionError, setActionError] = useState(null);
  // Estable: Modal vuelve a enfocar su primer control cada vez que cambia onClose.
  const closeDelete = useCallback(() => setToDelete(null), []);

  async function handleDownload(document) {
    setActionError(null);
    try {
      const { url } = await getDocumentDownloadUrl(document._id);
      // La URL firmada de Cloudinary responde como descarga: el panel no se abandona.
      window.location.assign(url);
    } catch (error) {
      setActionError(error);
    }
  }

  async function handleDelete(document) {
    await adminDocuments.remove(document._id);
    closeDelete();
    documents.reload();
  }

  return (
    <div className="flex flex-col gap-6 lg:px-8">
      <header>
        <h1 className="mt-1.5 font-heading text-4xl text-ink">Documentos</h1>
        <p className="mt-1.5 text-sm text-strong">Guarda comprobantes, recibos y facturas de tu tienda.</p>
      </header>
      <UploadDocumentForm onUploaded={documents.reload} />
      <div className="mt-6">
        <ImportSalesPanel />
      </div>
      <Panel title="Documentos subidos" description="Los archivos son privados: cada descarga usa un enlace temporal.">
        {documents.status === 'loading' && <LoadingNotice>Cargando documentos…</LoadingNotice>}
        {documents.status === 'error' && (
          <RetryAlert message={`No se pudieron cargar los documentos: ${documents.error.message}`} onRetry={documents.reload} className="py-6 text-sm" />
        )}
        {documents.status === 'success' && <DocumentsTable documents={documents.data} onDownload={handleDownload} onDelete={setToDelete} />}
        {actionError && <ErrorNotice error={actionError} />}
      </Panel>
      <Presence when={toDelete}>
        {(document) => (
          <DeleteDialog
            item={document}
            title="¿Eliminar documento?"
            message="El archivo se borra de forma permanente y no podrás recuperarlo."
            onClose={closeDelete}
            onConfirm={handleDelete}
          />
        )}
      </Presence>
    </div>
  );
}
