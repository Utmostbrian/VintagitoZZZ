import { useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { adminCollections, adminStyles } from '@/services/adminService';
import { WIREFRAME_DIALOG_FRAME } from '../wireframeDialog';
import { ImageUploadField } from './ImageUploadField';
import { uploadImages } from './uploadImages';

// Rect del diálogo en el wireframe P-10 «Añadir colección» (lienzo de 1440 con la barra lateral).
const COLLECTION_FRAME = `sm:max-w-[923px] ${WIREFRAME_DIALOG_FRAME} lg:[--dialog-left:358px] lg:[--dialog-right:159px] lg:[--dialog-top:357px] lg:[--dialog-height:406px] [--radius-modal:30px]`;
const FIELD_CLASS = 'min-h-11 w-full rounded-[9.5px] border border-line bg-receipt px-4 text-base lg:min-h-[39px]';
const ACTION_CLASS = 'w-[138px] rounded-[12px]! lg:pointer-fine:h-[42px] lg:pointer-fine:min-h-0 px-0 font-sans! text-2xl! font-semibold';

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
    <Modal open onClose={onClose} title="Editar presentación de la colección" hideClose classNames={{ frame: COLLECTION_FRAME }}>
      <form onSubmit={handleSubmit} className="px-6 pt-6 pb-8 sm:px-[30px] sm:pt-[23.5px] sm:pb-[53px]">
        <p aria-hidden="true" className="font-heading text-[1.875rem] leading-none">
          Editar presentación de la colección
        </p>
        <p className="mt-3 text-lg leading-none">Personaliza la imagen y el nombre de esta colección</p>
        <p className="mt-[35px] text-[1.375rem] leading-none font-medium">Imagen de tarjeta (página principal)</p>
        <div className="mt-[28.5px] grid gap-8 md:grid-cols-[420fr_401fr] md:gap-x-[29.5px]">
          <ImageUploadField
            label="Subir imagen"
            source={draft.portada}
            alt={`Portada de ${draft.nombre || 'la colección'}`}
            busy={status.busy}
            onFiles={handleCover}
            className="aspect-[420/155] rounded-[15.37px] lg:aspect-auto lg:h-[155px]"
            captionClassName="pb-[7px] text-xl"
          />
          <div className="flex flex-col gap-2">
            <label className="text-[1.375rem] leading-none font-medium md:-mt-0.5">
              <span className="md:pl-[3px]">Nombre de visualización</span>
              <input value={draft.nombre} onChange={(event) => update({ nombre: event.target.value })} className={`mt-[9px] md:mt-[11px] ${FIELD_CLASS}`} />
            </label>
            {status.error && (
              <p role="alert" className="font-semibold">
                {status.error}
              </p>
            )}
            <div className="mt-auto flex justify-end gap-[22px] pt-3 md:pt-[58px]">
              <Button type="submit" disabled={status.busy} className={ACTION_CLASS}>
                Guardar
              </Button>
              <Button variant="outline" onClick={onClose} className={`${ACTION_CLASS} border-2`}>
                Cancelar
              </Button>
            </div>
          </div>
        </div>
      </form>
    </Modal>
  );
}
