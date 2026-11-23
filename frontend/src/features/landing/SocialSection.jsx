import { useId } from 'react';
import { Link, useLocation } from 'react-router';
import { Icon } from '@/components/ui/Icon';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { SectionError } from '@/components/ui/SectionError';
import { Skeleton } from '@/components/ui/Skeleton';
import { productHref } from '@/features/catalog/productLink';
import { useAsync } from '@/hooks/useAsync';
import { listSocialPosts } from '@/services/siteService';

// Presentación de cada red en el wireframe Home: nombre visible, gato que se asoma, fotos y colores de la tarjeta.
const PLATFORM_CARDS = {
  instagram: {
    label: 'Instagram',
    mascot: { src: '/assets/mascot/pose5.webp', side: 'left-4 md:left-10' },
    postCount: 3,
    theme: 'border-4 border-ink bg-paper text-ink',
    accent: 'bg-ink text-paper',
  },
  tiktok: {
    label: 'TikTok',
    mascot: { src: '/assets/mascot/pose14.webp', side: 'right-4 md:right-10' },
    postCount: 2,
    theme: 'border-4 border-ink bg-ink text-paper',
    accent: 'bg-paper text-ink',
  },
};

const EXTERNAL_LINK = { target: '_blank', rel: 'noopener noreferrer' };

/** La foto lleva a la prenda vinculada (RF-14); sin prenda, a la publicación en la red. */
function PostLink({ post, className, children }) {
  const location = useLocation();
  const [productId] = post.product_ids;
  if (productId) {
    return (
      <Link to={productHref(location, productId)} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <a href={post.url} {...EXTERNAL_LINK} className={className}>
      {children}
    </a>
  );
}

function InstagramPosts({ posts }) {
  return (
    <>
      <ul className="grid grid-cols-3 gap-2">
        {posts.map((post) => (
          <li key={post.imagen}>
            <PostLink post={post} className="block aspect-[198/244] overflow-hidden rounded-(--radius-badge)">
              <ResponsiveImage source={post.imagen} alt={post.titulo ?? post.texto} width={198} height={244} sizes="200px" className="size-full object-cover" />
            </PostLink>
          </li>
        ))}
      </ul>
      {posts[0] && (
        <p className="mt-3 flex items-center gap-3 text-[0.8125rem]">
          <Icon name="heart" className="size-5" />
          <Icon name="message-circle" className="size-5" />
          <span>{posts[0].texto}</span>
        </p>
      )}
    </>
  );
}

function TiktokPosts({ posts }) {
  return (
    <ul className="grid grid-cols-2 gap-3">
      {posts.map((post) => (
        <li key={post.imagen}>
          <PostLink post={post} className="relative block aspect-[298/292] overflow-hidden rounded-(--radius-badge)">
            <ResponsiveImage source={post.imagen} alt={post.titulo ?? post.texto} width={298} height={292} sizes="300px" className="size-full object-cover" />
            <span className="absolute top-3 right-3 flex size-9 items-center justify-center rounded-full bg-paper text-ink">
              <Icon name="play" className="size-4" />
            </span>
            <span className="absolute inset-x-0 bottom-0 flex flex-col bg-linear-to-t from-ink/85 to-transparent px-3 pt-10 pb-3 text-left text-paper">
              {post.titulo && <span className="font-heading text-lg leading-tight md:text-2xl">{post.titulo}</span>}
              <span className="text-[0.8125rem]">{post.texto}</span>
            </span>
          </PostLink>
        </li>
      ))}
    </ul>
  );
}

function SocialCard({ profile, posts }) {
  const card = PLATFORM_CARDS[profile.plataforma];
  const Posts = profile.plataforma === 'tiktok' ? TiktokPosts : InstagramPosts;
  const shownPosts = posts.data?.filter((post) => post.plataforma === profile.plataforma).slice(0, card.postCount) ?? [];

  return (
    <li className="relative pt-24 md:pt-32">
      <img
        src={card.mascot.src}
        alt=""
        width="200"
        height="160"
        loading="lazy"
        className={`absolute top-0 h-auto w-28 md:w-44 ${card.mascot.side}`}
      />
      <article className={`relative flex h-full flex-col gap-4 rounded-(--radius-card) p-4 text-left md:p-6 ${card.theme}`}>
        <header className="flex items-center gap-3">
          <Icon name={profile.plataforma} className="size-8" />
          <div className="flex-1">
            <h3 className="font-heading text-2xl leading-none md:text-[1.9rem]">{card.label}</h3>
            <p className="text-[0.6875rem] tracking-wide uppercase">{profile.lema}</p>
          </div>
          <a
            href={profile.url}
            {...EXTERNAL_LINK}
            aria-label={`Abrir ${card.label} de @${profile.usuario}`}
            className="flex size-11 items-center justify-center"
          >
            <Icon name="arrow-up-right" className="size-7" />
          </a>
        </header>
        {posts.status === 'loading' && <Skeleton className="aspect-[2/1] rounded-(--radius-badge)" />}
        {posts.status === 'success' && <Posts posts={shownPosts} />}
        <hr className="border-current opacity-30" />
        <a href={profile.url} {...EXTERNAL_LINK} className="flex items-center justify-between gap-3">
          <span className="font-bold">@{profile.usuario}</span>
          <span className={`flex min-h-11 items-center rounded-full px-5 font-heading text-base ${card.accent}`}>
            Ver {card.label}
          </span>
        </a>
      </article>
    </li>
  );
}

/** «¡Nuestras Redes!»: perfiles de site.perfiles con publicaciones de GET /api/social/publicaciones (RF-13, RF-14). */
export function SocialSection({ profiles }) {
  const titleId = useId();
  const posts = useAsync(listSocialPosts, []);
  const shownProfiles = profiles.filter((profile) => PLATFORM_CARDS[profile.plataforma]);

  return (
    <section id="redes" aria-labelledby={titleId} className="mx-auto max-w-page scroll-mt-24 px-4 py-16 text-center">
      <h2 id={titleId} className="flex flex-col font-display leading-none">
        <span className="text-2xl md:text-[2.75rem]">Ven y siguenos en</span>
        <span className="text-4xl md:text-[4rem]">¡Nuestras Redes!</span>
      </h2>
      {posts.status === 'error' && <SectionError message="No pudimos cargar las publicaciones." onRetry={posts.reload} />}
      <ul className="mt-6 grid gap-8 lg:grid-cols-2">
        {shownProfiles.map((profile) => (
          <SocialCard key={profile.plataforma} profile={profile} posts={posts} />
        ))}
      </ul>
    </section>
  );
}
