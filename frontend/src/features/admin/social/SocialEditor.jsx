import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useAsync } from '@/hooks/useAsync';
import { LivePreview } from './LivePreview';
import { PostList } from './PostList';
import { ProfileList } from './ProfileList';
import { hasChanges, loadProductTitles, loadSocial, moveItem, newPost, newProfile, removeItem, replaceItem, saveSocial } from './socialDraft';

async function loadEditor() {
  const social = await loadSocial();
  return { social, titles: await loadProductTitles(social.publicaciones) };
}

function listActions(setDraft, collection, createItem) {
  const update = (transform) => setDraft((current) => ({ ...current, [collection]: transform(current[collection]) }));
  return {
    onChange: (index, changes) => update((items) => replaceItem(items, index, changes)),
    onMove: (index, offset) => update((items) => moveItem(items, index, offset)),
    onRemove: (index) => update((items) => removeItem(items, index)),
    onAdd: () => update((items) => [...items, createItem()]),
  };
}

function SocialForm({ initial }) {
  const { notify } = useToast();
  const [saved, setSaved] = useState(initial.social);
  const [draft, setDraft] = useState(initial.social);
  const [titles, setTitles] = useState(initial.titles);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  async function handleSave() {
    setSaving(true);
    setErrorMessage('');
    try {
      const synced = await saveSocial(saved, draft);
      // Lo guardado ya está en la API: si falla la recarga, el borrador sincronizado (con los _id nuevos) es la base.
      const fresh = await loadSocial().catch(() => synced);
      setSaved(fresh);
      setDraft(fresh);
      notify('Cambios guardados.');
    } catch (error) {
      setErrorMessage(error.message);
      if (error.draft) setDraft(error.draft);
      // Lo que alcanzó a guardarse pasa a ser la nueva base, para que reintentar no repita escrituras.
      await loadSocial().then(setSaved, () => {});
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col-reverse gap-4 md:flex-row md:items-start md:gap-10">
      <div className="min-w-0 flex-1 space-y-12">
        <ProfileList profiles={draft.perfiles} {...listActions(setDraft, 'perfiles', newProfile)} />
        <PostList
          posts={draft.publicaciones}
          titles={titles}
          onProductPicked={(product) => setTitles((current) => ({ ...current, [product._id]: product.titulo }))}
          {...listActions(setDraft, 'publicaciones', newPost)}
        />
      </div>
      <div className="flex flex-col gap-2 md:w-48 md:items-end">
        <Button size="sm" className="rounded-panel font-sans font-semibold" disabled={saving || !hasChanges(saved, draft)} onClick={handleSave}>
          {saving ? 'Guardando…' : 'Guardar cambios'}
        </Button>
        {errorMessage && (
          <p role="alert" className="text-sm md:text-right">
            No se guardó: {errorMessage}
          </p>
        )}
      </div>
    </div>
  );
}

/** P-13 Redes sociales (RF-28): perfiles y publicaciones que muestra la sección de redes de la landing. */
export default function SocialEditor() {
  const { status, data, error, reload } = useAsync(loadEditor, []);
  return (
    <div>
      <h1 className="font-heading text-[2.1rem] leading-tight">Redes sociales</h1>
      <p className="mt-1 text-sm text-strong">Administra los enlaces que verán tus clientes en la tienda.</p>

      <div className="mt-6 md:pl-6">
        {status === 'loading' && (
          <div aria-busy="true" aria-label="Cargando redes" className="space-y-5">
            <Skeleton className="h-6 w-48 rounded-panel" />
            <Skeleton className="h-11 rounded-panel" />
            <Skeleton className="h-11 rounded-panel" />
          </div>
        )}
        {status === 'error' && (
          <div role="alert" className="space-y-3">
            <p>No pudimos cargar tus redes: {error.message}</p>
            <Button size="sm" variant="outline" onClick={reload}>
              Reintentar
            </Button>
          </div>
        )}
        {status === 'success' && <SocialForm initial={data} />}
      </div>

      <div className="mt-12">
        <LivePreview />
      </div>
    </div>
  );
}
