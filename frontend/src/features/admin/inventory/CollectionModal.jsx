import { useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { adminCollections, adminStyles } from '@/services/adminService';
import { COLLECTION_DIALOG } from '../wireframeDialog';
import { ImageUploadField } from './ImageUploadField';
import { uploadImages } from './uploadImages';

// El SVG de Inventario titula en Coolvetica de 30 px; el de Mi página, en DM Sans.
const TITLE_CLASS = 'px-6 pt-6 font-heading text-[1.875rem] leading-none sm:px-7.5 sm:pt-[25px] sm:pb-0.75';

const isSameName = (left, right) => left.localeCompare(right, 'es', { sensitivity: 'base' }) === 0;

/** «Editar presentación de la colección» del wireframe P-10: portada (foto del banner de su página, cambio 38) y nombre visible. */
export function CollectionModal({ styles, onClose, onSaved }) {
  const [draft, setDraft] = useState({ nombre: '', portada: null });
  const [status, setStatus] = useState({ busy: false, error: null });
  // Estilos creados en un intento cuya colección falló: el reintento los reutiliza en vez de chocar con 409.
  const createdStyles = useRef([]);

  /** El TRD §3 exige estilo y el cambio 6 hace de cada colección su estilo: se reutiliza el homónimo o se crea. */
  async function styleIdFor(name) {
    const existing = [...styles, ...createdStyles.current].find((style) => isSameName(style.nombre, name));
    if (existing) return existing._id;
    const created = await adminStyles.create({ nombre: name });
    createdStyles.current.push(created);
    return created._id;
  }

  const update = (changes) => setDraft((current) => ({ ...current, ...changes }));

  async function handleCover(files) {
    setStatus({ busy: true, error: null });
    const { publicIds, error } = await uploadImages(files.slice(0, 1));
    if (publicIds.length) update({ portada: publicIds[0] });
    setStatus({ busy: false, error });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus({ busy: true, error: null });
    try {
      onSaved(await adminCollections.create({ ...draft, estilo_id: await styleIdFor(draft.nombre.trim()) }));
    } catch (error) {
      setStatus({ busy: false, error: error.message });
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Editar presentación de la colección"
      hideClose
      classNames={{ frame: COLLECTION_DIALOG.frame, box: COLLECTION_DIALOG.box, title: TITLE_CLASS }}
      className="text-ink"
    >
      <form onSubmit={handleSubmit} className={COLLECTION_DIALOG.form}>
        <p className={COLLECTION_DIALOG.subtitle}>Personaliza la imagen y el nombre de esta colección</p>
        <p className="mt-6 text-xl font-semibold sm:mt-5.75 sm:text-[22px]/9">Imagen de tarjeta (página principal)</p>
        <div className={`mt-6 sm:mt-5.5 ${COLLECTION_DIALOG.grid}`}>
          <ImageUploadField
            label="Subir imagen"
            source={draft.portada}
            alt={`Portada de ${draft.nombre || 'la colección'}`}
            busy={status.busy}
            onFiles={handleCover}
            className={COLLECTION_DIALOG.image}
            captionClassName="from-21% to-ink/88 to-89% pb-[7px] text-xl"
          />
          <div className="sm:-mt-2">
            <label>
              <span className="block text-xl font-semibold sm:pl-1 sm:text-[22px]/[32.2px]">Nombre de visualización</span>
              <input value={draft.nombre} onChange={(event) => update({ nombre: event.target.value })} className={`mt-1.5 text-2xl font-semibold ${COLLECTION_DIALOG.field}`} />
            </label>
            {status.error && (
              <p role="alert" className="mt-4 text-sm">
                {status.error}
              </p>
            )}
            <div className={COLLECTION_DIALOG.actions}>
              <Button type="submit" size="sm" disabled={status.busy} className={COLLECTION_DIALOG.action}>
                Guardar
              </Button>
              <Button variant="outline" size="sm" onClick={onClose} className={COLLECTION_DIALOG.action}>
                Cancelar
              </Button>
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
}
