import { useSite } from '@/context/SiteContext';
import { env } from '@/lib/env';

/** La marca sale de los bloques «seo» y «portada» del sitio, como en el HTML que el Core API arma para los bots. */
export function useBrand() {
  const site = useSite();
  if (site.status !== 'success') return null;
  const { seo, portada } = site.data.site.bloques;
  return {
    name: seo?.titulo || new URL(env.siteUrl).hostname,
    description: seo?.texto ?? '',
    image: portada && { source: portada.cloudinary_public_id, alt: portada.texto_alternativo },
  };
}
