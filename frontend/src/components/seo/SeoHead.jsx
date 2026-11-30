import { breadcrumbJsonLd, serializeJsonLd, SOCIAL_IMAGE_TRANSFORMS, socialMetaTags } from '@vintagitozzz/database/seo';
import { useSearchParams } from 'react-router';
import { PRODUCT_QUERY_PARAM } from '@/features/catalog/productLink';
import { publicImageUrl } from '@/utils/cloudinary';
import { siteUrl } from './paths';
import { useBrand } from './useBrand';

function structuredData({ brand, breadcrumbs, jsonLd }) {
  if (!breadcrumbs) return jsonLd;
  const crumbs = [{ name: brand.name, path: '/' }, ...breadcrumbs].map(({ name, path }) => ({ name, url: siteUrl(path) }));
  return [...jsonLd, breadcrumbJsonLd(crumbs)];
}

/**
 * Título, descripción, canónica (sin query), Open Graph y JSON-LD de una vista pública con las etiquetas nativas
 * de React 19. React no deduplica las etiquetas del head: con una ficha abierta (?prenda) solo queda la suya.
 */
export function SeoHead({ title, description, path, image, type = 'website', breadcrumbs, jsonLd = [] }) {
  const brand = useBrand();
  const [searchParams] = useSearchParams();
  if (!brand || searchParams.has(PRODUCT_QUERY_PARAM) !== (type === 'product')) return null;

  const fullTitle = title ? `${title} | ${brand.name}` : brand.name;
  const pageDescription = description || brand.description;
  const url = siteUrl(path);
  const shared = image ?? brand.image;
  const socialImage = shared && { url: publicImageUrl(shared.source, SOCIAL_IMAGE_TRANSFORMS), alt: shared.alt };
  const tags = socialMetaTags({ type, siteName: brand.name, title: fullTitle, description: pageDescription, url, image: socialImage });

  return (
    <>
      <title>{fullTitle}</title>
      {pageDescription && <meta name="description" content={pageDescription} />}
      <link rel="canonical" href={url} />
      {tags.map((tag) => (
        <meta key={tag.property ?? tag.name} {...tag} />
      ))}
      {structuredData({ brand, breadcrumbs, jsonLd }).map((data) => (
        <script key={data['@type']} type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />
      ))}
    </>
  );
}

/** El panel y el carrito no son contenido para los buscadores. */
export const NoIndex = () => <meta name="robots" content="noindex, nofollow" />;
