import { useAsync } from '@/hooks/useAsync';
import { getSiteContent, listSocialPosts } from '@/services/siteService';
import { PreviewHeader } from '../dashboard/PreviewHeader';
import { isPreviewPlatform } from './previewPlatforms';
import { SocialPreviewCard } from './SocialPreviewCard';

const SOCIAL_SECTION = '/#redes';
// Márgenes (107 y 119 px sobre los 1099 px interiores) y columnas de 430 px del wireframe P-13 como tope: en anchos menores se encogen en proporción.
const WIREFRAME_GRID = 'lg:mr-[min(119px,10.83%)] lg:ml-[min(107px,9.74%)] lg:grid-cols-[repeat(2,minmax(0,430px))]';

async function loadPreview() {
  const [{ perfiles }, posts] = await Promise.all([getSiteContent(), listSocialPosts()]);
  return { profiles: perfiles.filter((profile) => isPreviewPlatform(profile.plataforma)), posts };
}

function PreviewBody({ preview }) {
  if (preview.status === 'loading') return <p className="px-8 py-10">Cargando…</p>;
  if (preview.status === 'error') return <p className="px-8 py-10">No pudimos cargar la vista en vivo: {preview.error.message}</p>;
  const { profiles, posts } = preview.data;
  return (
    <div className="px-4 pt-[22px] pb-10 lg:px-0 lg:pt-[23px]">
      <p className="flex flex-col items-center text-center font-heading leading-none">
        <span className="text-[33px]">Ven y siguenos en</span>
        <span className="text-[46.5px]">¡Nuestras Redes!</span>
      </p>
      <ul className={`mt-[70px] grid gap-[89px] lg:mt-[36px] lg:gap-[13px] ${WIREFRAME_GRID}`}>
        {profiles.map((profile) => (
          <li key={profile.plataforma}>
            <SocialPreviewCard profile={profile} posts={posts.filter((post) => post.plataforma === profile.plataforma)} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** «Vista en vivo» del wireframe P-13: la sección de redes de la tienda con los datos publicados; «Actualizar» los vuelve a pedir. */
export function SocialPreview() {
  const preview = useAsync(loadPreview, []);
  return (
    <section aria-label="Vista en vivo" className="overflow-hidden rounded-card border-2 border-ink">
      <PreviewHeader onRefresh={preview.reload} href={SOCIAL_SECTION} />
      <div className="bg-paper">
        <PreviewBody preview={preview} />
      </div>
    </section>
  );
}
