import { useEffect, useState } from 'react';
import { useBlocker } from 'react-router';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Presence } from '@/components/ui/Presence';
import { useAsync } from '@/hooks/useAsync';
import { getSiteAdmin } from '@/services/adminService';
import { listFeaturedProducts, listStyles } from '@/services/productService';
import { WIREFRAME_DIALOG_FRAME } from '../wireframeDialog';
import { BrandCarouselSection } from './BrandCarouselSection';
import { CoverCollectionsSection } from './CoverCollectionsSection';
import { duplicateBrandName, missingBrandName, saveDraft, toDraft } from './editorState';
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

const EDITOR_COLUMN = 'lg:px-8';
const LEAVE_BUTTON_CLASS = 'min-h-12.25 w-40.25 rounded-xl! font-sans text-[1.6rem]! font-bold';

function LeaveDialog({ blocker, onSave }) {
  const saveAndLeave = async () => {
    if (await onSave()) blocker.proceed();
  };
  return (
    <Modal
      open
      onClose={blocker.reset}
      title="¿Estás seguro de salir?"
      hideClose
      classNames={{
        frame: `max-w-[491px] ${WIREFRAME_DIALOG_FRAME} lg:[--dialog-left:581px] lg:[--dialog-right:368px] lg:[--dialog-top:382px] lg:[--dialog-height:247px]`,
        box: 'sm:rounded-[28.5px]',
        title: 'px-6 pt-5 text-4xl leading-none font-bold sm:px-10',
      }}
      className="text-center"
    >
      <p className="px-6 text-[1.4375rem] leading-8 sm:px-10">Tienes modificaciones pendientes. Si sales ahora podrías perderlas.</p>
      <div className="flex flex-wrap justify-center gap-4 px-6 pt-11 pb-7 sm:justify-between sm:pr-8.5 sm:pl-10.25">
        <Button onClick={saveAndLeave} className={LEAVE_BUTTON_CLASS}>
          Guardar
        </Button>
        <Button variant="outline" onClick={blocker.proceed} className={LEAVE_BUTTON_CLASS}>
          Salir
        </Button>
      </div>
    </Modal>
  );
}

function SiteEditorForm({ initial, styles }) {
  const [draft, setDraft] = useState(() => toDraft(initial));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const blocker = useUnsavedChangesWarning(dirty);
  const limits = initial.site.limites_portada;

  const change = (field) => (value) => {
    setDraft((current) => ({ ...current, [field]: value }));
    setDirty(true);
    setError('');
  };

  const save = async () => {
    if (saving) return false;
    if (missingBrandName(draft)) {
      setError('Escribe el nombre de la marca nueva.');
      return false;
    }
    if (duplicateBrandName(draft)) {
      setError('Ya hay una marca con ese nombre.');
      return false;
    }
    setSaving(true);
    try {
      setDraft(await saveDraft(draft));
      setDirty(false);
      setError('');
      return true;
    } catch (saveError) {
      setError(saveError.message);
      return false;
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={EDITOR_COLUMN}>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="pt-1.5">
          <h1 className="font-heading text-4xl">Mi página</h1>
          <p className="mt-2.75 text-sm text-strong">Edita y organiza tu contenido</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <Button
            onClick={save}
            size="sm"
            className="mt-1.5 rounded-md! px-1! font-sans font-semibold lg:pointer-fine:min-h-9.5 lg:pointer-fine:w-33.75"
          >
            Guardar cambios
          </Button>
          {error && (
            <p role="alert" className="max-w-xs text-right text-sm">
              {error}
            </p>
          )}
        </div>
      </header>
      <div inert={saving} className="mt-10.25 space-y-6">
        <BrandCarouselSection brands={draft.brands} onChange={change('brands')} />
        <FeaturedProductsSection products={draft.featured} limit={limits.destacados} onChange={change('featured')} />
        <CoverCollectionsSection covers={draft.covers} styles={styles} limit={limits.colecciones} onChange={change('covers')} />
      </div>
      <p className="mt-6.5 text-[0.625rem] text-strong">Los cambios se aplicarán al guardar.</p>
      <Presence when={blocker.state === 'blocked' ? blocker : null}>{(blocked) => <LeaveDialog blocker={blocked} onSave={save} />}</Presence>
    </div>
  );
}

const loadEditor = () => Promise.all([getSiteAdmin(), listFeaturedProducts(), listStyles()]);

/** P-14 «Mi página» (RF-06, RF-26): marcas, destacados y colecciones de la portada. */
export default function SiteEditor() {
  const { status, data } = useAsync(loadEditor, []);

  if (status === 'loading') return <p className={`text-strong ${EDITOR_COLUMN}`}>Cargando Mi página…</p>;
  if (status === 'error') return <p role="alert" className={EDITOR_COLUMN}>No pudimos cargar el contenido de la portada.</p>;
  return <SiteEditorForm initial={{ site: data[0], featured: data[1] }} styles={data[2]} />;
}
