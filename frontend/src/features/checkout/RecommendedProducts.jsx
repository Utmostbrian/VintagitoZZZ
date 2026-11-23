import { useId } from 'react';
import { useAsync } from '@/hooks/useAsync';
import { listFeaturedProducts } from '@/services/productService';
import { ProductCard } from '@/features/catalog/ProductCard';
import { focusNeighbourButton } from './focusNeighbourButton';

// Una fila del wireframe CARRITO.
const RECOMMENDED_COUNT = 4;

/**
 * «Prendas que te pueden interesar»: destacadas disponibles que no están en el carrito. La tarjeta
 * agregada sale de la lista, así que el foco pasa a la vecina (o a `onFocusLost`) y `announce` dice qué se agregó.
 */
export function RecommendedProducts({ excludedIds, onFocusLost, announce }) {
  const headingId = useId();
  const { status, data } = useAsync(listFeaturedProducts, []);
  const products = (data ?? [])
    .filter((product) => product.estado_stock === 'disponible' && !excludedIds.includes(product._id))
    .slice(0, RECOMMENDED_COUNT);

  const handleAdd = (product, addButton) => {
    if (!focusNeighbourButton(addButton, 'article')) onFocusLost();
    announce(`Agregaste ${product.titulo} al carrito.`);
  };

  if (status !== 'success' || !products.length) return null;

  return (
    <section aria-labelledby={headingId} className="mt-16 lg:mt-[102.26px] lg:pl-[26px]">
      <h2 id={headingId} className="font-heading text-[1.75rem] leading-none lg:text-[2rem]">
        Prendas que te pueden interesar
      </h2>
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:mt-[37.74px] lg:grid-cols-[repeat(4,259px)] lg:gap-x-[79px]">
        {products.map((product, index) => (
          <ProductCard
            key={product._id}
            product={product}
            listName="carrito"
            position={index + 1}
            onAdd={(addButton) => handleAdd(product, addButton)}
          />
        ))}
      </div>
    </section>
  );
}
