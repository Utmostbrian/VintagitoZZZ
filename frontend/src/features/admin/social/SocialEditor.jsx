import { useState } from 'react';
import { useAsync } from '@/hooks/useAsync';
import { adminSocialProfiles } from '@/services/adminService';
import { ProfileList } from './ProfileList';
import { SocialPreview } from './SocialPreview';
import { hasChanges, saveProfiles } from './socialDraft';

function SocialForm({ initial }) {
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  async function handleSave() {
    setSaving(true);
    setErrorMessage('');
    try {
      const confirmed = await saveProfiles(saved, draft);
      setSaved(confirmed);
      setDraft(confirmed);
    } catch (error) {
      setErrorMessage(error.message);
      if (error.saved) setSaved(error.saved);
    } finally {
      setSaving(false);
    }
  }

  const changeUrl = (id, url) => setDraft((current) => current.map((profile) => (profile._id === id ? { ...profile, url } : profile)));
  const removeProfile = (id) => setDraft((current) => current.filter((profile) => profile._id !== id));

  return (
    <div className="lg:pl-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="pt-px font-heading text-lg leading-none">Tus redes actuales</h2>
          <p className="mt-[9px] text-xs text-strong">Agrega o edita los enlaces de Instagram y TikTok que se mostrarán en tu página.</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <button
            type="button"
            aria-busy={saving}
            disabled={saving || !hasChanges(saved, draft)}
            onClick={handleSave}
            className="h-11 w-[118px] rounded-md bg-ink text-xs font-semibold text-paper lg:pointer-fine:h-10"
          >
            Guardar cambios
          </button>
          {errorMessage && (
            <p role="alert" className="text-sm">
              No se guardó: {errorMessage}
            </p>
          )}
        </div>
      </div>
      <div className="mt-6">
        <ProfileList profiles={draft} locked={saving} onChange={changeUrl} onRemove={removeProfile} />
      </div>
    </div>
  );
}

/** P-13 Redes sociales (RF-28): enlaces de los perfiles y vista en vivo de la sección de redes de la tienda. */
export default function SocialEditor() {
  const { status, data, error } = useAsync(adminSocialProfiles.list, []);
  return (
    <div className="text-ink lg:wf-column-832/1152">
      <h1 className="pt-2 font-heading text-4xl leading-none">Redes sociales</h1>
      <p className="mt-4 text-sm text-strong">Administra los enlaces que verán tus clientes en la tienda.</p>

      <div className="mt-[18px]">
        {status === 'loading' && <p className="lg:pl-6">Cargando…</p>}
        {status === 'error' && (
          <p role="alert" className="lg:pl-6">
            No pudimos cargar tus redes: {error.message}
          </p>
        )}
        {status === 'success' && <SocialForm initial={data} />}
      </div>

      <div className="mt-[58px] lg:mr-[22px] lg:ml-[27px]">
        <SocialPreview />
      </div>
    </div>
  );
}
