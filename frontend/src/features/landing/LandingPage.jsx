import { organizationJsonLd, webSiteJsonLd } from '@vintagitozzz/database/seo';
import { catalogPath, siteUrl } from '@/components/seo/paths';
import { SeoHead } from '@/components/seo/SeoHead';
import { useBrand } from '@/components/seo/useBrand';
import { AsyncStatus } from '@/components/ui/AsyncStatus';
import { useSite } from '@/context/SiteContext';
import { SEARCH_PARAM } from '@/features/catalog/useFilters';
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

const HOME_PATH = '/';

function LandingSeo() {
  const brand = useBrand();
  if (!brand) return null;
  const url = siteUrl(HOME_PATH);
  const jsonLd = [
    organizationJsonLd({ name: brand.name, url }),
    webSiteJsonLd({ name: brand.name, url, searchUrl: siteUrl(catalogPath()), searchParam: SEARCH_PARAM }),
  ];
  return <SeoHead path={HOME_PATH} jsonLd={jsonLd} />;
}

/** P-01 Landing (wireframe Alta_Fidelidad__Home): todo el contenido sale de GET /api/sitio y del catálogo. */
export default function LandingPage() {
  return (
    <div className="overflow-x-clip pb-10 lg:pb-0">
      <LandingSeo />
      <SiteSections />
    </div>
  );
}
