import { AsyncStatus } from '@/components/ui/AsyncStatus';
import { useSite } from '@/context/SiteContext';
import { CategoryGrid } from './CategoryGrid';
import { FeaturedGrid } from './FeaturedGrid';
import { Hero } from './Hero';
import { SocialSection } from './SocialSection';
import { StyleGrid } from './StyleGrid';

function SiteSections() {
  const { status, data } = useSite();
  if (status !== 'success') return <AsyncStatus status={status} errorText="No pudimos cargar la portada." />;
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
    <div className="mobile-canvas overflow-x-clip max-lg:pb-[165.4px]">
      <SiteSections />
    </div>
  );
}
