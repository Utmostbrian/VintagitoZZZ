import { SectionError } from '@/components/ui/SectionError';
import { Skeleton } from '@/components/ui/Skeleton';
import { useSite } from '@/context/SiteContext';
import { CategoryGrid } from './CategoryGrid';
import { FeaturedGrid } from './FeaturedGrid';
import { Hero } from './Hero';
import { SocialSection } from './SocialSection';
import { StyleGrid } from './StyleGrid';

function SiteSections() {
  const { status, data, reload } = useSite();
  if (status === 'loading') return <Skeleton className="h-[420px] md:h-[592px]" />;
  if (status === 'error') return <SectionError message="No pudimos cargar la portada." onRetry={reload} />;
  const { site, styles } = data;
  return (
    <>
      <Hero cover={site.bloques.portada} brands={site.marcas} />
      <CategoryGrid cards={site.categorias_portada} />
      <FeaturedGrid />
      <StyleGrid cards={site.colecciones_portada} styles={styles} />
      <SocialSection profiles={site.perfiles} />
    </>
  );
}

/** P-01 Landing (wireframe Alta_Fidelidad__Home): todo el contenido sale de GET /api/sitio y del catálogo. */
export default function LandingPage() {
  return (
    <div className="overflow-x-clip pb-10">
      <SiteSections />
    </div>
  );
}
