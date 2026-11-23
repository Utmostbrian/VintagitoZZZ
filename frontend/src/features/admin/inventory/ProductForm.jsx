import { useCallback, useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Modal } from '@/components/ui/Modal';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { currencySymbol } from '@/lib/money';
import { adminProducts } from '@/services/adminService';
import { CollectionModal } from './CollectionModal';
import { ImageUploadField } from './ImageUploadField';
import { uploadImages } from './uploadImages';

const PUBLICATION_OPTIONS = [
  { value: 'borrador', label: 'Borrador' },
  { value: 'programada', label: 'Programada' },
  { value: 'publicada', label: 'Publicada' },
];
const CONDITION_MAX = 10;
const BOX_CLASS = 'min-h-11 rounded-(--radius-panel) border border-line/40 bg-paper px-3 text-sm';

/** Fecha ISO a «AAAA-MM-DDTHH:mm» en hora local, el formato de input datetime-local. */
function toLocalInput(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

const toIso = (localValue) => (localValue ? new Date(localValue).toISOString() : null);
const toNumberOrNull = (value) => (value === '' ? null : Number(value));

function draftFrom(product) {
  return {
    titulo: product?.titulo ?? '',
    tipo_id: product?.tipo_id ?? '',
    coleccion_id: product?.coleccion_id ?? '',
    talla_etiqueta: product?.talla_etiqueta ?? '',
    condicion: product?.condicion ?? '',
    largo: product?.medidas_cm?.largo ?? '',
    ancho: product?.medidas_cm?.pecho ?? '',
    precio: product?.precio ?? '',
    costo: product?.costo ?? '',
    estado_publicacion: product?.estado_publicacion ?? 'borrador',
    publicar_en: toLocalInput(product?.publicar_en),
    destacado: Boolean(product?.destacado),
    destacado_desde: toLocalInput(product?.destacado?.desde),
    destacado_hasta: toLocalInput(product?.destacado?.hasta),
    imagenes: product?.imagenes ?? [],
  };
}

/** «Ancho» del wireframe es el ancho de pecho de la prenda en plano (`medidas_cm.pecho` del TRD §3). */
function payloadFrom(draft, { product, canSeeCost }) {
  const measures = { ...product?.medidas_cm, largo: toNumberOrNull(draft.largo), pecho: toNumberOrNull(draft.ancho) };
  const hasMeasures = Object.values(measures).some((value) => value != null);
  return {
    titulo: draft.titulo.trim(),
    tipo_id: draft.tipo_id,
    coleccion_id: draft.coleccion_id,
    talla_etiqueta: draft.talla_etiqueta.trim() || null,
    condicion: toNumberOrNull(draft.condicion),
    medidas_cm: hasMeasures ? measures : null,
    precio: Number(draft.precio),
    ...(canSeeCost ? { costo: toNumberOrNull(draft.costo) } : {}),
    estado_publicacion: draft.estado_publicacion,
    publicar_en: draft.estado_publicacion === 'programada' ? toIso(draft.publicar_en) : null,
    destacado: draft.destacado ? { desde: toIso(draft.destacado_desde), hasta: toIso(draft.destacado_hasta) } : null,
    imagenes: draft.imagenes,
  };
}

/** Línea «Talla: L - XL ✎» del wireframe: el valor es un campo editable sin borde. */
function SpecField({ label, prefix, suffix, ...inputProps }) {
  const inputId = useId();
  return (
    <div className="flex items-center gap-2 text-2xl">
      <label htmlFor={inputId} className="shrink-0">
        {label}
        <span aria-hidden="true">:</span>
      </label>
      {prefix && <span>{prefix}</span>}
      <input id={inputId} className="field-sizing-content min-w-12 max-w-40 border-b border-line/40 bg-transparent hover:border-line focus:border-ink" {...inputProps} />
      {suffix && <span>{suffix}</span>}
      <Icon name="pencil" className="size-4 shrink-0 text-muted" />
    </div>
  );
}

function Select({ label, value, onChange, placeholder, options }) {
  return (
    <label className="flex flex-col">
      <select value={value} onChange={(event) => onChange(event.target.value)} aria-label={label} className={`${BOX_CLASS} min-w-32`}>
        <option value="" disabled>
          {placeholder}
        </option>
        {options.map((option) => (
          <option key={option._id} value={option._id}>
            {option.nombre}
          </option>
        ))}
      </select>
    </label>
  );
}

function RemovePhotoButton({ number, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Quitar foto ${number}`}
      className="absolute top-1 right-1 flex size-11 items-center justify-center rounded-full bg-ink/80 text-paper"
    >
      <Icon name="x" className="size-4" />
    </button>
  );
}

/** Miniaturas de las fotos que siguen a la portada; tocar una la vuelve portada. */
function Gallery({ images, onRemove, onMakeCover }) {
  if (images.length < 2) return null;
  return (
    <ul className="mt-6 grid grid-cols-3 gap-6">
      {images.slice(1).map((image, index) => (
        <li key={image} className="relative aspect-square bg-field">
          <button type="button" onClick={() => onMakeCover(image)} aria-label={`Usar foto ${index + 2} como portada`} className="size-full">
            <ResponsiveImage source={image} alt="" width={110} height={110} sizes="110px" className="size-full object-cover" />
          </button>
          <RemovePhotoButton number={index + 2} onClick={() => onRemove(image)} />
        </li>
      ))}
    </ul>
  );
}

/**
 * Modal «Añadir / editar producto» del wireframe P-10 (RF-16, RF-17). Guarda contra el API y
 * muestra su mensaje si rechaza el cambio. El costo solo lo ve y lo envía el administrador (TRD §5).
 */
export function ProductForm({ product, taxonomies, canSeeCost, onClose, onSaved, onCollectionCreated }) {
  const [draft, setDraft] = useState(() => draftFrom(product));
  const [status, setStatus] = useState({ busy: false, uploading: false, error: null });
  const [collectionModalOpen, setCollectionModalOpen] = useState(false);
  const collectionModalRef = useRef(false);
  const title = product ? 'Editar prenda' : 'Añadir prenda';

  const update = (changes) => setDraft((current) => ({ ...current, ...changes }));
  const withoutImage = (image) => draft.imagenes.filter((item) => item !== image);
  const removeImage = (image) => update({ imagenes: withoutImage(image) });
  const makeCover = (image) => update({ imagenes: [image, ...withoutImage(image)] });
  const bind = (field) => ({ value: draft[field], onChange: (event) => update({ [field]: event.target.value }) });

  // Escape llega también a este modal cuando la colección está abierta encima: solo cierra la de arriba.
  const handleClose = useCallback(() => {
    if (!collectionModalRef.current) onClose();
  }, [onClose]);

  const toggleCollectionModal = useCallback((open) => {
    collectionModalRef.current = open;
    setCollectionModalOpen(open);
  }, []);
  const closeCollectionModal = useCallback(() => toggleCollectionModal(false), [toggleCollectionModal]);

  async function handleImages(files) {
    setStatus({ busy: false, uploading: true, error: null });
    try {
      const uploaded = await uploadImages(files);
      setDraft((current) => ({ ...current, imagenes: [...current.imagenes, ...uploaded] }));
      setStatus({ busy: false, uploading: false, error: null });
    } catch (error) {
      setStatus({ busy: false, uploading: false, error: error.message });
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus({ busy: true, uploading: false, error: null });
    const payload = payloadFrom(draft, { product, canSeeCost });
    try {
      const saved = product ? await adminProducts.update(product._id, payload) : await adminProducts.create(payload);
      onSaved(saved);
    } catch (error) {
      setStatus({ busy: false, uploading: false, error: error.message });
    }
  }

  function handleCollectionSaved(collection) {
    update({ coleccion_id: collection._id });
    closeCollectionModal();
    onCollectionCreated();
  }

  return (
    <>
      <Modal open onClose={handleClose} title={title} hideTitle size="lg" className="sm:max-w-[846px]">
        <form onSubmit={handleSubmit} className="grid gap-8 px-6 pt-16 pb-10 sm:px-14 md:grid-cols-[minmax(0,378px)_1fr]">
          <div className="relative">
            <ImageUploadField
              label="Subir imágenes"
              source={draft.imagenes[0]}
              alt={draft.titulo || 'Foto principal de la prenda'}
              multiple
              busy={status.uploading}
              onFiles={handleImages}
              className="aspect-[378/492]"
            />
            {draft.imagenes[0] && <RemovePhotoButton number={1} onClick={() => removeImage(draft.imagenes[0])} />}
            <Gallery images={draft.imagenes} onRemove={removeImage} onMakeCover={makeCover} />
          </div>

          <div className="flex min-w-0 flex-col gap-5">
            <textarea
              aria-label="Nombre de la prenda"
              placeholder="Nombre de la prenda"
              rows={3}
              {...bind('titulo')}
              className="resize-none bg-transparent font-display text-[2rem] leading-[1.35] uppercase placeholder:text-muted"
            />
            <div className="flex flex-wrap gap-4">
              <Select label="Categoría" placeholder="Categoría" value={draft.tipo_id} onChange={(tipo_id) => update({ tipo_id })} options={taxonomies.types} />
              <Select label="Colección" placeholder="Colección" value={draft.coleccion_id} onChange={(coleccion_id) => update({ coleccion_id })} options={taxonomies.collections} />
              <button type="button" onClick={() => toggleCollectionModal(true)} className={BOX_CLASS}>
                + Añadir colección
              </button>
            </div>

            <div className="space-y-1">
              <SpecField label="Talla" {...bind('talla_etiqueta')} />
              <SpecField label="Estado" type="number" min="1" max={CONDITION_MAX} step="1" suffix={`/${CONDITION_MAX}`} {...bind('condicion')} />
              <SpecField label="Largo" type="number" min="0" suffix="cm" {...bind('largo')} />
              <SpecField label="Ancho" type="number" min="0" suffix="cm" {...bind('ancho')} />
            </div>

            <fieldset className="grid gap-3 text-sm sm:grid-cols-2">
              <legend className="sr-only">Publicación</legend>
              <label className="flex flex-col gap-1">
                Publicación
                <select {...bind('estado_publicacion')} className={BOX_CLASS}>
                  {PUBLICATION_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              {draft.estado_publicacion === 'programada' && (
                <label className="flex flex-col gap-1">
                  Publicar el
                  <input type="datetime-local" required {...bind('publicar_en')} className={BOX_CLASS} />
                </label>
              )}
              <label className="flex min-h-11 items-center gap-2 sm:col-span-2">
                <input type="checkbox" checked={draft.destacado} onChange={(event) => update({ destacado: event.target.checked })} className="size-5 accent-ink" />
                Destacar en la página principal
              </label>
              {draft.destacado && (
                <>
                  <label className="flex flex-col gap-1">
                    Destacado desde
                    <input type="datetime-local" required {...bind('destacado_desde')} className={BOX_CLASS} />
                  </label>
                  <label className="flex flex-col gap-1">
                    Destacado hasta
                    <input type="datetime-local" required {...bind('destacado_hasta')} className={BOX_CLASS} />
                  </label>
                </>
              )}
            </fieldset>

            <div className="mt-auto space-y-2">
              <SpecField label="Precio" type="number" min="0" step="any" prefix={currencySymbol} {...bind('precio')} />
              {canSeeCost && <SpecField label="Costo" type="number" min="0" step="any" prefix={currencySymbol} {...bind('costo')} />}
            </div>
            {status.error && (
              <p role="alert" className="font-semibold">
                {status.error}
              </p>
            )}
            <Button type="submit" size="lg" disabled={status.busy || status.uploading} className="self-start rounded-(--radius-panel)!">
              Guardar cambios
            </Button>
          </div>
        </form>
      </Modal>
      {/* Fuera del diálogo de la prenda para que cada modal atrape el foco solo en lo suyo. */}
      {collectionModalOpen && <CollectionModal styles={taxonomies.styles} onClose={closeCollectionModal} onSaved={handleCollectionSaved} />}
    </>
  );
}
