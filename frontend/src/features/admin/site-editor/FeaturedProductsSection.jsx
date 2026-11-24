import { useState } from 'react';
import { Presence } from '@/components/ui/Presence';
import { EditorSection, TextAction } from './EditorSection';
import { PresentationCard } from './PresentationCard';
import { ProductPickerModal } from './ProductPickerModal';

/**
 * Productos destacados de la portada (RF-06): siempre `limit` espacios; uno libre se llena con «Editar».
 * «Mostrar» es el texto que el SVG de 02 Mi página _ Inicio dibuja en todas estas tarjetas; libera el espacio.
 */
export function FeaturedProductsSection({ products, limit, onChange }) {
  // null: selector cerrado; un índice reemplaza esa tarjeta y products.length llena el primer espacio libre.
  const [slot, setSlot] = useState(null);
  const freeSlots = Math.max(limit - products.length, 0);

  const select = (product) => {
    const next = [...products];
    next[slot] = product;
    onChange(next);
    setSlot(null);
  };

  return (
    <EditorSection title="Productos destacados" description={`Selecciona hasta ${limit} productos para la portada.`}>
      <ul aria-label="Productos destacados" className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6 lg:gap-6.5">
        {products.map((product, index) => (
          <PresentationCard key={product._id} title={product.titulo} source={product.imagenes[0]} alt={product.titulo}>
            <TextAction onClick={() => setSlot(index)}>Editar</TextAction>
            <span aria-hidden="true">·</span>
            <TextAction onClick={() => onChange(products.filter((item) => item._id !== product._id))}>Mostrar</TextAction>
          </PresentationCard>
        ))}
        {Array.from({ length: freeSlots }, (_, index) => (
          <PresentationCard key={`free-${index}`}>
            <TextAction onClick={() => setSlot(products.length)} aria-label={`Editar espacio libre ${products.length + index + 1}`}>
              Editar
            </TextAction>
          </PresentationCard>
        ))}
      </ul>
      <Presence when={slot}>
        {() => <ProductPickerModal selectedIds={products.map((product) => product._id)} onSelect={select} onClose={() => setSlot(null)} />}
      </Presence>
    </EditorSection>
  );
}
