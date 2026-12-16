import { useCallback, useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Modal } from '@/components/ui/Modal';
import { Presence } from '@/components/ui/Presence';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { useIsAdmin } from '@/context/AuthContext';
import { MISSING_PHOTO_MESSAGE, lacksRequiredPhoto } from '@/lib/imageUpload';
import { currencySymbol } from '@/lib/money';
import { adminProducts } from '@/services/adminService';
import { WIREFRAME_DIALOG_FRAME } from '../wireframeDialog';
import { CollectionModal } from './CollectionModal';
import { Dropdown } from './Dropdown';
import { ImageUploadField } from './ImageUploadField';
import { uploadImages } from './uploadImages';

const CONDITION_MAX = 10;
// El wireframe no tiene control de publicación: la prenda nueva sale publicada; editar no la toca.
const NEW_PRODUCT_PUBLICATION = 'publicada';
// Huella del formulario en sus wireframes: PATA.png de 219.338 px girada 24.9954° sobre la esquina del diálogo.
export const FORM_PAW = '[--paw-top:-82.05px] [--paw-right:-73.22px]';
// Rect del diálogo en el wireframe P-10 «Añadir_editar_producto» (lienzo de 1440 con la barra lateral).
const INVENTORY_FRAME = `sm:max-w-[849px] ${WIREFRAME_DIALOG_FRAME} lg:[--dialog-left:394px] lg:[--dialog-right:197px] lg:[--dialog-height:780px] ${FORM_PAW}`;

const toNumberOrNull = (value) => (value === '' ? null : Number(value));

function draftFrom(product) {
  return {
    titulo: product?.titulo ?? '',
    tipo_id: product?.tipo_id?._id ?? '',
    coleccion_id: product?.coleccion_id?._id ?? '',
    talla_etiqueta: product?.talla_etiqueta ?? '',
    condicion: product?.condicion ?? '',
    largo: product?.medidas_cm?.largo ?? '',
    ancho: product?.medidas_cm?.pecho ?? '',
    precio: product?.precio ?? '',
    costo: product?.costo ?? '',
    imagenes: product?.imagenes ?? [],
  };
}

/**
 * «Ancho» del wireframe es el ancho de pecho de la prenda en plano (`medidas_cm.pecho` del TRD §3).
 * Al editar se envían solo los campos del formulario: el PATCH conserva publicación y destacado. El precio
 * de compra (`costo`) va solo si edita el admin; sin él, el PATCH del curador tampoco lo toca.
 */
function payloadFrom(draft, product) {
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
    imagenes: draft.imagenes,
    ...(product ? {} : { estado_publicacion: NEW_PRODUCT_PUBLICATION }),
  };
}

/** Línea «Talla: L - XL ✎» del wireframe: el valor es un campo editable sin borde. */
function SpecField({ label, suffix, valueClassName = '', ...inputProps }) {
  const inputId = useId();
  return (
    <div className="flex items-baseline gap-2">
      <label htmlFor={inputId} className="shrink-0">
        {label}
        <span aria-hidden="true">:</span>
      </label>
      <input id={inputId} className={`field-sizing-content min-w-12 max-w-40 border-b border-line/40 bg-transparent hover:border-line focus:border-ink ${valueClassName}`} {...inputProps} />
      {suffix && <span className={valueClassName}>{suffix}</span>}
      <Icon name="pencil" className="size-3 shrink-0 self-center text-muted" />
    </div>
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
    <ul className="mt-7.5 grid grid-cols-3 gap-6">
      {images.slice(1).map((image, index) => (
        <li key={image} className="relative aspect-[110/107.5] overflow-hidden bg-field">
          <button type="button" onClick={() => onMakeCover(image)} aria-label={`Usar foto ${index + 2} como portada`} className="size-full">
            <ResponsiveImage source={image} alt="" width={110} height={110} sizes="110px" className="size-full object-cover" />
          </button>
          <RemovePhotoButton number={index + 2} onClick={() => onRemove(image)} />
        </li>
      ))}
    </ul>
  );
}

/** Opciones de un desplegable de una sola elección: la marcada es `selectedId`. */
const radioOptions = (items, selectedId) => items.map((item) => ({ value: item._id, label: item.nombre, checked: item._id === selectedId }));

/**
 * Modal «Añadir / editar producto» del wireframe P-10 (RF-16, RF-17). Guarda contra el API y
 * muestra su mensaje si rechaza el cambio. `frameClassName` lo ubica donde lo dibuja el wireframe
 * de la pantalla que lo abre.
 */
export function ProductForm({ product, taxonomies, onClose, onSaved, onCollectionCreated, frameClassName = INVENTORY_FRAME }) {
  const [draft, setDraft] = useState(() => draftFrom(product));
  const [status, setStatus] = useState({ busy: false, uploading: false, error: null });
  const [collectionModalOpen, setCollectionModalOpen] = useState(false);
  const collectionModalRef = useRef(false);
  const isAdmin = useIsAdmin();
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
    const { publicIds, error } = await uploadImages(files);
    setDraft((current) => ({ ...current, imagenes: [...current.imagenes, ...publicIds] }));
    setStatus({ busy: false, uploading: false, error });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const payload = { ...payloadFrom(draft, product), ...(isAdmin && { costo: toNumberOrNull(draft.costo) }) };
    if (lacksRequiredPhoto({ ...product, ...payload })) {
      setStatus({ busy: false, uploading: false, error: MISSING_PHOTO_MESSAGE });
      return;
    }
    setStatus({ busy: true, uploading: false, error: null });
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
      <Modal open onClose={handleClose} title={title} classNames={{ frame: frameClassName }}>
        <form
          onSubmit={handleSubmit}
          className="grid gap-8 px-6 pt-16 pb-10 sm:px-14 md:grid-cols-[minmax(0,378px)_1fr] lg:min-h-[774px] lg:grid-cols-[378fr_338fr] lg:gap-x-[34px] lg:pt-[67px] lg:pr-8 lg:pb-[78px] lg:pl-[61px]"
        >
          <div className="relative">
            <ImageUploadField
              label="Subir imágenes"
              source={draft.imagenes[0]}
              alt={draft.titulo || 'Foto principal de la prenda'}
              multiple
              busy={status.uploading}
              onFiles={handleImages}
              className="aspect-[378/491] bg-field lg:aspect-auto lg:h-[491px]"
            />
            {draft.imagenes[0] && <RemovePhotoButton number={1} onClick={() => removeImage(draft.imagenes[0])} />}
            <Gallery images={draft.imagenes} onRemove={removeImage} onMakeCover={makeCover} />
          </div>

          <div className="flex min-w-0 flex-col lg:pb-[50px]">
            <textarea
              aria-label="Nombre de la prenda"
              placeholder="Nombre de la prenda"
              rows={3}
              {...bind('titulo')}
              className="resize-none bg-transparent font-display text-[2rem] leading-[1.35] uppercase lg:leading-[44px] placeholder:text-muted"
            />
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-3 lg:mt-px">
              <Dropdown
                label="Colección"
                legend="Colección de la prenda"
                type="radio"
                options={radioOptions(taxonomies.collections, draft.coleccion_id)}
                onSelect={(coleccion_id) => update({ coleccion_id })}
              />
              <button
                type="button"
                onClick={() => toggleCollectionModal(true)}
                className="min-h-11 w-32 rounded-[5.5px] border border-field bg-paper text-xs text-strong lg:pointer-fine:min-h-10"
              >
                + Añadir colección
              </button>
            </div>

            <div className="mt-[26px] text-2xl leading-[31px]">
              <SpecField label="Talla" {...bind('talla_etiqueta')} />
              <SpecField label="Estado" type="number" min="1" max={CONDITION_MAX} step="1" suffix={`/${CONDITION_MAX}`} {...bind('condicion')} />
              <SpecField label="Largo" type="number" min="0" suffix="cm" {...bind('largo')} />
              <SpecField label="Ancho" type="number" min="0" suffix="cm" {...bind('ancho')} />
            </div>

            {/* La prenda exige categoría y colección (TRD §3); el SVG «Elegir colección de la prenda» pone Colección junto a + Añadir colección, así que la categoría baja al hueco libre. */}
            <div className="mt-6">
              <Dropdown
                label="Categoría"
                legend="Categoría de la prenda"
                type="radio"
                options={radioOptions(taxonomies.types, draft.tipo_id)}
                onSelect={(tipo_id) => update({ tipo_id })}
              />
            </div>

            <div className="mt-auto pt-8 text-2xl">
              <SpecField
                label="Precio de venta"
                type="number"
                min="0"
                step="any"
                suffix={currencySymbol}
                valueClassName="text-[42px] font-medium leading-none"
                {...bind('precio')}
              />
              {isAdmin && (
                <SpecField label="Precio de compra" type="number" min="0" step="any" suffix={currencySymbol} {...bind('costo')} />
              )}
            </div>
            {status.error && (
              <p role="alert" className="mt-3 font-semibold">
                {status.error}
              </p>
            )}
            <Button
              type="submit"
              disabled={status.busy || status.uploading}
              className="mt-[11px] h-[65px] w-[253px] px-0 pb-1 font-sans! text-2xl! font-semibold"
            >
              Guardar cambios
            </Button>
          </div>
        </form>
      </Modal>
      {/* Fuera del diálogo de la prenda para que cada modal atrape el foco solo en lo suyo. */}
      <Presence when={collectionModalOpen}>
        {() => <CollectionModal styles={taxonomies.styles} onClose={closeCollectionModal} onSaved={handleCollectionSaved} />}
      </Presence>
    </>
  );
}
