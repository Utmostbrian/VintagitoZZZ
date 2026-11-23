import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { ACCEPTED_IMAGE_TYPES } from '@/lib/imageUpload';
import { DraftImage } from './DraftImage';
import { EditorSection, TextAction } from './EditorSection';
import { moveItem, newBrand } from './editorState';
import { ImageProblem, ImageUploadField } from './ImageUploadField';
import { useImagePicker } from './useImagePicker';

const KEY_OFFSETS = { ArrowLeft: -1, ArrowRight: 1 };
// Las flechas van centradas en el margen lateral de la sección, fuera de la fila de logos, como en el wireframe.
const ARROW_CLASS = 'absolute top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center lg:pointer-fine:size-5';
const TILE_CLASS = 'relative h-17.5 w-41 shrink-0 snap-start';

/** Logo del carrusel: el botón mueve la marca con ← → y al pulsarlo abre el selector para cambiar su imagen. */
function BrandTile({ brand, position, total, buttonRef, onKeyDown, onImage, onRename }) {
  const fileInput = useRef(null);
  const { pick, message } = useImagePicker(onImage);
  const label = brand.nombre || 'Marca nueva';
  const nameId = useId();
  // Una marca recién subida aún no tiene imagen guardada; su nombre es el texto alternativo del logo.
  const needsName = !brand.imagen;

  return (
    <>
      <button
        type="button"
        ref={buttonRef}
        onClick={() => fileInput.current?.click()}
        onKeyDown={onKeyDown}
        aria-label={`${label}, posición ${position} de ${total}. Cambiar imagen; usa las flechas para moverla`}
        className="size-full cursor-grab overflow-hidden rounded-(--radius-panel) border border-ink bg-paper"
      >
        <DraftImage file={brand.upload} source={brand.imagen} alt={brand.nombre} width={164} height={70} sizes="164px" className="size-full object-contain p-1" />
      </button>
      <input
        ref={fileInput}
        type="file"
        tabIndex={-1}
        accept={ACCEPTED_IMAGE_TYPES.join(',')}
        aria-label={`Cambiar imagen de ${label}`}
        onChange={pick}
        className="sr-only"
      />
      {needsName && (
        <>
          <label htmlFor={nameId} className="sr-only">
            Nombre de la marca
          </label>
          <input
            id={nameId}
            required
            value={brand.nombre}
            onChange={(event) => onRename(event.target.value)}
            placeholder="Nombre de la marca"
            className="mt-1 min-h-11 w-full rounded-(--radius-panel) bg-field px-2 text-xs lg:pointer-fine:min-h-8"
          />
        </>
      )}
      <ImageProblem message={message} />
    </>
  );
}

/** Carrusel de marcas (RF-26): reordenar arrastrando o con ← →, añadir una marca y cambiar su logo. */
export function BrandCarouselSection({ brands, onChange }) {
  const [announcement, setAnnouncement] = useState('');
  const draggedIndex = useRef(null);
  const scroller = useRef(null);
  const addInput = useRef(null);
  const tileButtons = useRef(new Map());
  const pendingFocus = useRef(null);

  useEffect(() => {
    if (!pendingFocus.current) return;
    tileButtons.current.get(pendingFocus.current)?.focus();
    pendingFocus.current = null;
  }, [brands]);

  const update = (key, changes) => onChange(brands.map((brand) => (brand.key === key ? { ...brand, ...changes } : brand)));

  const move = (from, to) => {
    const next = moveItem(brands, from, to);
    if (next === brands) return;
    pendingFocus.current = brands[from].key;
    setAnnouncement(`${brands[from].nombre} movida a la posición ${to + 1} de ${brands.length}.`);
    onChange(next);
  };

  const handleKeyDown = (event, index) => {
    const offset = KEY_OFFSETS[event.key];
    if (!offset) return;
    event.preventDefault();
    move(index, index + offset);
  };

  const scrollBy = (direction) => scroller.current?.scrollBy({ left: direction * scroller.current.clientWidth, behavior: 'smooth' });

  return (
    <EditorSection
      title="Carrusel de marcas"
      description="Arrastra para cambiar el orden de las marcas."
      action={
        <TextAction onClick={() => addInput.current?.click()} className="text-xs font-medium lg:pointer-fine:mt-1.5 lg:pointer-fine:mr-0.5">
          + Añadir marca
        </TextAction>
      }
    >
      <div className="relative">
        <button type="button" aria-label="Ver marcas anteriores" onClick={() => scrollBy(-1)} className={`${ARROW_CLASS} -left-2.5 -translate-x-1/2`}>
          <span className="flex size-4 items-center justify-center rounded-full bg-ink text-paper">
            <Icon name="chevron-left" className="size-3" />
          </span>
        </button>
        {/* Seis logos de 164 px con 26 px entre sí ocupan 1114 px; el wireframe los dibuja en 1112, así que la fila asoma 2 px sobre el margen. */}
        <ul ref={scroller} aria-label="Marcas del carrusel" className="flex lg:-mr-0.5 snap-x gap-6.5 overflow-x-auto py-1">
          {brands.map((brand, index) => (
            <li
              key={brand.key}
              draggable
              onDragStart={(event) => {
                draggedIndex.current = index;
                event.dataTransfer?.setData('text/plain', brand.nombre);
              }}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                if (draggedIndex.current !== null) move(draggedIndex.current, index);
                draggedIndex.current = null;
              }}
              className={TILE_CLASS}
            >
              <BrandTile
                brand={brand}
                position={index + 1}
                total={brands.length}
                buttonRef={(node) => (node ? tileButtons.current.set(brand.key, node) : tileButtons.current.delete(brand.key))}
                onKeyDown={(event) => handleKeyDown(event, index)}
                onImage={(file) => update(brand.key, { upload: file })}
                onRename={(nombre) => update(brand.key, { nombre })}
              />
            </li>
          ))}
          <li className={TILE_CLASS}>
            <ImageUploadField
              inputRef={addInput}
              onSelect={(file) => onChange([...brands, newBrand(file)])}
              className="h-17.5 rounded-(--radius-panel)"
              captionClassName="px-2 pb-2 text-[0.625rem]"
            />
          </li>
        </ul>
        <button type="button" aria-label="Ver marcas siguientes" onClick={() => scrollBy(1)} className={`${ARROW_CLASS} -right-2.5 translate-x-1/2`}>
          <span className="flex size-4 items-center justify-center rounded-full bg-ink text-paper">
            <Icon name="chevron-right" className="size-3" />
          </span>
        </button>
      </div>
      <p className="mt-9 text-[0.625rem] text-muted">Rotación automática</p>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </EditorSection>
  );
}
