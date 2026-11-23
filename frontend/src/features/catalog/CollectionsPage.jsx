import { Link } from 'react-router';
import { Button } from '@/components/ui/Button';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { Skeleton } from '@/components/ui/Skeleton';
import { useSite } from '@/context/SiteContext';

const COVER_SIZES = '(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw';

/** /colecciones: un acceso por cada estilo activo, con la foto de portada que define el sitio (RF-01). */
export default function CollectionsPage() {
  const site = useSite();

  return (
    <div className="page-container flex flex-col gap-10 py-12 lg:py-16">
      <h1 className="font-display text-5xl sm:text-7xl">Colecciones</h1>
      {site.status === 'loading' && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="aspect-[4/3]" />
          ))}
        </div>
      )}
      {site.status === 'error' && (
        <div role="alert" className="flex flex-col items-center gap-4 text-center">
          <p className="text-lg">No pudimos cargar las colecciones.</p>
          <Button onClick={site.reload}>Reintentar</Button>
        </div>
      )}
      {site.status === 'success' && (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {site.data.styles.map((style) => {
            const cover = site.data.site.colecciones_portada.find((item) => item.estilo === style.slug && item.visible);
            return (
              <li key={style.slug}>
                <Link to={`/colecciones/${style.slug}`} className="group relative block aspect-[4/3] overflow-hidden border-4 border-ink bg-ink">
                  {cover && (
                    <ResponsiveImage
                      source={cover.cloudinary_public_id}
                      alt=""
                      width={400}
                      height={300}
                      sizes={COVER_SIZES}
                      className="size-full object-cover brightness-75 transition-transform group-hover:scale-105"
                    />
                  )}
                  <span className="absolute inset-x-0 bottom-0 p-5 font-display text-4xl text-paper">{style.nombre}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
