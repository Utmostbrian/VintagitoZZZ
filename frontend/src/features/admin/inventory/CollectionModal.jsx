import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { adminCollections } from '@/services/adminService';
import { ImageUploadField } from './ImageUploadField';
import { uploadImages } from './uploadImages';

const FIELD_CLASS = 'min-h-11 w-full rounded-(--radius-panel) border border-line bg-field px-4 text-xl';

/**
 * «Editar presentación de la colección» del wireframe P-10: portada de la tarjeta de la página
 * principal y nombre visible. El estilo es obligatorio en el TRD §3, por eso se elige aquí.
 */
export function CollectionModal({ collection, styles, onClose, onSaved }) {
  const [draft, setDraft] = useState({
    nombre: collection?.nombre ?? '',
    estilo_id: collection?.estilo_id ?? '',
    portada: collection?.portada ?? null,
  });
  const [status, setStatus] = useState({ busy: false, error: null });

  const update = (changes) => setDraft((current) => ({ ...current, ...changes }));

  async function handleCover(files) {
    setStatus({ busy: true, error: null });
    try {
      const [portada] = await uploadImages(files.slice(0, 1));
      update({ portada });
      setStatus({ busy: false, error: null });
    } catch (error) {
      setStatus({ busy: false, error: error.message });
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus({ busy: true, error: null });
    try {
      const saved = collection ? await adminCollections.update(collection._id, draft) : await adminCollections.create(draft);
      onSaved(saved);
    } catch (error) {
      setStatus({ busy: false, error: error.message });
    }
  }

  return (
    <Modal open onClose={onClose} title="Editar presentación de la colección" size="lg" className="sm:max-w-[920px]">
      <form onSubmit={handleSubmit} className="px-6 pt-2 pb-8 sm:px-8">
        <p className="text-lg">Personaliza la imagen y el nombre de esta colección</p>
        <p className="mt-8 text-2xl">Imagen de tarjeta (página principal)</p>
        <div className="mt-6 grid gap-8 md:grid-cols-[420px_1fr]">
          <ImageUploadField
            label="Subir imagen"
            source={draft.portada}
            alt={`Portada de ${draft.nombre || 'la colección'}`}
            busy={status.busy}
            onFiles={handleCover}
            className="aspect-[420/155] rounded-(--radius-card)"
          />
          <div className="flex flex-col gap-4">
            <label className="text-2xl">
              Nombre de visualización
              <input
                value={draft.nombre}
                onChange={(event) => update({ nombre: event.target.value })}
                className={`mt-2 ${FIELD_CLASS}`}
              />
            </label>
            <label className="text-lg">
              Estilo
              <select value={draft.estilo_id} onChange={(event) => update({ estilo_id: event.target.value })} className={`mt-2 ${FIELD_CLASS}`}>
                <option value="" disabled>
                  Elige un estilo
                </option>
                {styles.map((style) => (
                  <option key={style._id} value={style._id}>
                    {style.nombre}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
        {status.error && (
          <p role="alert" className="mt-4 font-semibold">
            {status.error}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-5">
          <Button type="submit" disabled={status.busy} className="min-w-34">
            Guardar
          </Button>
          <Button variant="outline" onClick={onClose} className="min-w-34">
            Cancelar
          </Button>
        </div>
      </form>
    </Modal>
  );
}
