import { useId } from 'react';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useAsync } from '@/hooks/useAsync';
import { listFeaturedProducts } from '@/services/productService';
import { ProductCard } from '@/features/catalog/ProductCard';
import { focusNeighbourButton } from './focusNeighbourButton';

// Una fila del wireframe CARRITO.
const RECOMMENDED_COUNT = 4;

/**
 * «Prendas que te pueden interesar»: destacadas disponibles que no están en el carrito. La tarjeta
 * agregada sale de la lista, así que el foco pasa a la vecina (o a `onFocusLost`) y el aviso dice qué se agregó.
 */
export function RecommendedProducts({ excludedIds, onFocusLost }) {
  const headingId = useId();
  const { notify } = useToast();
  const { status, data } = useAsync(listFeaturedProducts, []);
  const products = (data ?? [])
    .filter((product) => product.estado_stock === 'disponible' && !excludedIds.includes(product._id))
    .slice(0, RECOMMENDED_COUNT);

  const handleAdd = (product, addButton) => {
    if (!focusNeighbourButton(addButton, 'article')) onFocusLost();
    notify(`Agregaste ${product.titulo} al carrito.`);
  };

  if (status === 'error' || (status === 'success' && !products.length)) return null;

  return (
    <section aria-labelledby={headingId} className="mt-16">
      <h2 id={headingId} className="font-heading text-[1.75rem]">
        Prendas que te pueden interesar
      </h2>
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 lg:gap-6">
        {status === 'success'
          ? products.map((product, index) => (
              <ProductCard
                key={product._id}
                product={product}
                listName="carrito"
                position={index + 1}
                onAdd={(addButton) => handleAdd(product, addButton)}
              />
            ))
          : Array.from({ length: RECOMMENDED_COUNT }, (_, index) => <Skeleton key={index} className="aspect-[261/396]" />)}
      </div>
    </section>
  );
}
