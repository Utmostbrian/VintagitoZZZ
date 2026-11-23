import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { BrandModal } from './BrandModal';
import { DraftImage } from './DraftImage';
import { EditorSection, TextAction } from './EditorSection';
import { moveItem, newBrand } from './editorState';

const KEY_OFFSETS = { ArrowLeft: -1, ArrowRight: 1 };

function BrandTile({ brand }) {
  if (!brand.upload && !brand.imagen) {
    return <span className="flex size-full items-end justify-center bg-linear-to-b from-paper to-ink pb-2 text-xs text-paper">Subir imagen</span>;
  }
  return <DraftImage file={brand.upload} source={brand.imagen} alt={brand.nombre} width={164} height={70} sizes="164px" className="size-full object-contain p-1" />;
}

/** Carrusel de marcas (RF-26): reordenar arrastrando o con ← →, añadir y cambiar el logo. */
export function BrandCarouselSection({ brands, onChange }) {
  const [editing, setEditing] = useState(null);
  const [announcement, setAnnouncement] = useState('');
  const draggedIndex = useRef(null);
  const scroller = useRef(null);
  const tileButtons = useRef(new Map());
  const pendingFocus = useRef(null);

  useEffect(() => {
    if (!pendingFocus.current) return;
    tileButtons.current.get(pendingFocus.current)?.focus();
    pendingFocus.current = null;
  }, [brands]);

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

  const apply = (brand) => {
    const exists = brands.some((item) => item.key === brand.key);
    onChange(exists ? brands.map((item) => (item.key === brand.key ? brand : item)) : [...brands, newBrand(brand)]);
    setEditing(null);
  };

  const remove = () => {
    onChange(brands.filter((item) => item.key !== editing.brand.key));
    setEditing(null);
  };

  const scrollBy = (direction) => scroller.current?.scrollBy({ left: direction * scroller.current.clientWidth, behavior: 'smooth' });

  return (
    <EditorSection
      title="Carrusel de marcas"
      description="Arrastra para cambiar el orden de las marcas."
      action={<TextAction onClick={() => setEditing({ brand: null })}>+ Añadir marca</TextAction>}
    >
      <div className="flex items-center gap-1">
        <button type="button" aria-label="Ver marcas anteriores" onClick={() => scrollBy(-1)} className="flex size-11 shrink-0 items-center justify-center">
          <span className="flex size-4 items-center justify-center rounded-full bg-ink text-paper">
            <Icon name="chevron-left" className="size-3" />
          </span>
        </button>
        <ul ref={scroller} aria-label="Marcas del carrusel" className="flex min-w-0 flex-1 snap-x gap-6 overflow-x-auto py-1">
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
              className="h-[70px] w-[164px] shrink-0 snap-start"
            >
              <button
                type="button"
                ref={(node) => (node ? tileButtons.current.set(brand.key, node) : tileButtons.current.delete(brand.key))}
                onClick={() => setEditing({ brand })}
                onKeyDown={(event) => handleKeyDown(event, index)}
                aria-label={`${brand.nombre}, posición ${index + 1} de ${brands.length}. Editar; usa las flechas para moverla`}
                className="size-full cursor-grab overflow-hidden rounded-(--radius-panel) border border-ink bg-paper"
              >
                <BrandTile brand={brand} />
              </button>
            </li>
          ))}
        </ul>
        <button type="button" aria-label="Ver marcas siguientes" onClick={() => scrollBy(1)} className="flex size-11 shrink-0 items-center justify-center">
          <span className="flex size-4 items-center justify-center rounded-full bg-ink text-paper">
            <Icon name="chevron-right" className="size-3" />
          </span>
        </button>
      </div>
      <p className="mt-8 text-xs text-line">Rotación automática</p>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      {editing && <BrandModal brand={editing.brand} onApply={apply} onRemove={remove} onClose={() => setEditing(null)} />}
    </EditorSection>
  );
}
