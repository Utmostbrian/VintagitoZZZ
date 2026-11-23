import { useState } from 'react';
import { EditorSection, TextAction } from './EditorSection';
import { PresentationCard } from './PresentationCard';
import { ProductPickerModal } from './ProductPickerModal';

/** Productos destacados de la portada (RF-06): hasta `limit` prendas en el orden elegido. */
export function FeaturedProductsSection({ products, limit, onChange }) {
  // null: selector cerrado; un índice reemplaza esa tarjeta y products.length añade una nueva.
  const [slot, setSlot] = useState(null);
  const emptySlots = Math.max(limit - products.length, 0);

  const select = (product) => {
    const next = [...products];
    next[slot] = product;
    onChange(next);
    setSlot(null);
  };

  return (
    <EditorSection title="Productos destacados" description={`Selecciona hasta ${limit} productos para la portada.`}>
      <ul aria-label="Productos destacados" className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {products.map((product, index) => (
          <PresentationCard key={product._id} title={product.titulo} source={product.imagenes[0]} alt={product.titulo}>
            <TextAction onClick={() => setSlot(index)}>Editar</TextAction>
            <span aria-hidden="true">·</span>
            <TextAction onClick={() => onChange(products.filter((item) => item._id !== product._id))}>Quitar</TextAction>
          </PresentationCard>
        ))}
        {Array.from({ length: emptySlots }, (_, index) => (
          <li key={`empty-${index}`} className="h-[104px]">
            <button
              type="button"
              onClick={() => setSlot(products.length)}
              className="size-full rounded-(--radius-panel) border border-dashed border-line bg-canvas text-sm font-semibold hover:bg-receipt"
            >
              Añadir producto
            </button>
          </li>
        ))}
      </ul>
      {slot !== null && (
        <ProductPickerModal selectedIds={products.map((product) => product._id)} onSelect={select} onClose={() => setSlot(null)} />
      )}
    </EditorSection>
  );
}
