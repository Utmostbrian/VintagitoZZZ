import { useEffect, useState } from 'react';
import { useBlocker } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useAsync } from '@/hooks/useAsync';
import { getSiteAdmin } from '@/services/adminService';
import { listFeaturedProducts, listStyles } from '@/services/productService';
import { BrandCarouselSection } from './BrandCarouselSection';
import { CoverCollectionsSection } from './CoverCollectionsSection';
import { saveDraft, toDraft } from './editorState';
import { FeaturedProductsSection } from './FeaturedProductsSection';

function useUnsavedChangesWarning(dirty) {
  const blocker = useBlocker(dirty);
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  return blocker;
}

function LeaveDialog({ blocker, onSave }) {
  const saveAndLeave = async () => {
    if (await onSave()) blocker.proceed();
  };
  return (
    <Modal open onClose={blocker.reset} title="¿Estás seguro de salir?" size="sm" className="text-center">
      <p className="px-6 pt-2 text-xl sm:px-10">Tienes modificaciones pendientes. Si sales ahora podrías perderlas.</p>
      <div className="flex flex-wrap justify-center gap-4 px-6 pt-6 pb-8 sm:justify-between sm:px-10">
        <Button onClick={saveAndLeave}>Guardar</Button>
        <Button variant="outline" onClick={blocker.proceed}>
          Salir
        </Button>
      </div>
    </Modal>
  );
}

function SiteEditorForm({ initial, styles }) {
  const { notify } = useToast();
  const [draft, setDraft] = useState(() => toDraft(initial));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const blocker = useUnsavedChangesWarning(dirty);
  const limits = initial.site.limites_portada;

  const change = (field) => (value) => {
    setDraft((current) => ({ ...current, [field]: value }));
    setDirty(true);
  };

  const save = async () => {
    setSaving(true);
    try {
      setDraft(await saveDraft(draft));
      setDirty(false);
      notify('Cambios guardados.');
      return true;
    } catch (error) {
      notify(error.message);
      return false;
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-4xl">Mi página</h1>
          <p className="mt-2 text-strong">Edita y organiza tu contenido</p>
        </div>
        <Button onClick={save} disabled={!dirty || saving} size="sm" className="rounded-(--radius-panel)! font-sans font-semibold">
          {saving ? 'Guardando…' : 'Guardar cambios'}
        </Button>
      </header>
      <div inert={saving} className="mt-10 space-y-6">
        <BrandCarouselSection brands={draft.brands} onChange={change('brands')} />
        <FeaturedProductsSection products={draft.featured} limit={limits.destacados} onChange={change('featured')} />
        <CoverCollectionsSection covers={draft.covers} styles={styles} limit={limits.colecciones} onChange={change('covers')} />
      </div>
      <p className="mt-8 text-xs text-strong">Los cambios se aplicarán al guardar.</p>
      {blocker.state === 'blocked' && <LeaveDialog blocker={blocker} onSave={save} />}
    </>
  );
}

const loadEditor = () => Promise.all([getSiteAdmin(), listFeaturedProducts(), listStyles()]);

/** P-14 «Mi página» (RF-06, RF-26): marcas, destacados y colecciones de la portada. */
export default function SiteEditor() {
  const { status, data, reload } = useAsync(loadEditor, []);

  return (
    <div>
      {status === 'loading' && (
        <div aria-busy="true" aria-label="Cargando Mi página" className="space-y-6">
          <Skeleton className="h-12 w-56" />
          <Skeleton className="h-44 w-full" />
          <Skeleton className="h-44 w-full" />
        </div>
      )}
      {status === 'error' && (
        <p role="alert">
          No pudimos cargar el contenido de la portada.{' '}
          <button type="button" onClick={reload} className="min-h-11 underline">
            Reintentar
          </button>
        </p>
      )}
      {status === 'success' && <SiteEditorForm initial={{ site: data[0], featured: data[1] }} styles={data[2]} />}
    </div>
  );
}
