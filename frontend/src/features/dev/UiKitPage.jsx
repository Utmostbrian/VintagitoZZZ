import { useState } from 'react';
import { StockBadge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Modal } from '@/components/ui/Modal';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { ProductCard } from '@/features/catalog/ProductCard';
import { SectionError } from '@/features/landing/SectionError';
import { useAsync } from '@/hooks/useAsync';
import { listFeaturedProducts } from '@/services/productService';

const BUTTON_VARIANTS = ['primary', 'outline', 'inverse', 'ghostOnDark'];
const DARK_BACKGROUND_VARIANTS = new Set(['inverse', 'ghostOnDark']);
const BUTTON_SIZES = ['sm', 'md', 'lg'];
const STOCK_STATES = ['disponible', 'reservada', 'vendida'];
const SAMPLE_ICONS = ['search', 'shopping-cart', 'heart', 'instagram', 'tiktok', 'chevron-left', 'chevron-right', 'x'];

function KitSection({ title, children }) {
  return (
    <section aria-label={title} className="border-t-2 border-ink py-8">
      <h2 className="mb-4 font-heading text-2xl">{title}</h2>
      {children}
    </section>
  );
}

function ProductCardStates() {
  const featured = useAsync(listFeaturedProducts, []);
  if (featured.status === 'loading') return <Skeleton className="h-96" />;
  if (featured.status === 'error') {
    return <SectionError message="No pudimos cargar una prenda de ejemplo." onRetry={featured.reload} />;
  }
  const [sample] = featured.data;
  if (!sample) return <p>No hay prendas destacadas para mostrar.</p>;
  return (
    <div className="grid grid-cols-2 gap-6 md:grid-cols-3">
      {STOCK_STATES.map((status, index) => (
        <ProductCard key={status} product={{ ...sample, estado_stock: status }} listName="ui-kit" position={index} />
      ))}
    </div>
  );
}

/** /dev/ui-kit (TRD §2): estados visuales de components/ui para revisarlos contra los wireframes. */
export default function UiKitPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const { notify } = useToast();

  return (
    <div className="mx-auto max-w-page px-4 py-12">
      <h1 className="font-display text-4xl">UI kit</h1>
      <KitSection title="Botones">
        {BUTTON_VARIANTS.map((variant) => (
          <div
            key={variant}
            className={`mb-3 flex flex-wrap items-center gap-3 p-3 ${DARK_BACKGROUND_VARIANTS.has(variant) ? 'bg-ink' : ''}`}
          >
            {BUTTON_SIZES.map((size) => (
              <Button key={size} variant={variant} size={size}>
                {variant} {size}
              </Button>
            ))}
            <Button variant={variant} disabled>
              Deshabilitado
            </Button>
          </div>
        ))}
      </KitSection>
      <KitSection title="Estado de stock">
        <div className="flex gap-3">
          {STOCK_STATES.map((status) => (
            <StockBadge key={status} status={status} />
          ))}
        </div>
      </KitSection>
      <KitSection title="Íconos">
        <ul className="flex flex-wrap gap-4">
          {SAMPLE_ICONS.map((name) => (
            <li key={name}>
              <Icon name={name} label={name} className="size-8" />
            </li>
          ))}
        </ul>
      </KitSection>
      <KitSection title="Tarjeta de prenda">
        <ProductCardStates />
      </KitSection>
      <KitSection title="Imagen responsiva">
        <ResponsiveImage source="/assets/mascot/logo2.webp" alt="Logotipo de ejemplo" width={240} height={240} className="h-auto w-60" />
      </KitSection>
      <KitSection title="Carga y error">
        <Skeleton className="mb-4 h-24 w-full max-w-md" />
        <SectionError message="Ejemplo de error con reintento." onRetry={() => notify('Reintento de ejemplo')} />
      </KitSection>
      <KitSection title="Modal y aviso">
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => setModalOpen(true)}>Abrir modal</Button>
          <Button variant="outline" onClick={() => notify('Aviso de ejemplo')}>
            Mostrar aviso
          </Button>
        </div>
        <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Modal de ejemplo" size="sm">
          <p className="px-6 pb-8 sm:px-10">Contenido del modal.</p>
        </Modal>
      </KitSection>
    </div>
  );
}
