import { Icon } from '@/components/ui/Icon';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { PLATFORM_CARDS } from './previewPlatforms';

function InstagramPost({ post }) {
  return (
    <ResponsiveImage source={post.imagen} alt={post.texto} width={132} height={163} sizes="132px" className="aspect-[132/163] w-full object-cover" />
  );
}

function TiktokPost({ post }) {
  return (
    <div className="relative">
      <ResponsiveImage source={post.imagen} alt={post.titulo ?? post.texto} width={199} height={195} sizes="199px" className="aspect-[199/195] w-full object-cover" />
      <span aria-hidden="true" className="absolute top-[10px] right-[10.6px] flex size-[22px] items-center justify-center rounded-full bg-ink">
        <span className="ml-px h-[9.3px] w-[7.3px] bg-paper [clip-path:polygon(0_0,100%_50%,0_100%)]" />
      </span>
      <span className="absolute inset-0 bg-linear-to-t from-ink/80 via-transparent to-transparent" />
      <span className="absolute inset-x-0 bottom-0 flex flex-col px-[11.7px] pb-[9px] text-paper">
        {post.titulo && <span className="text-[15.6px] leading-none font-bold">{post.titulo}</span>}
        <span className="mt-[5px] text-[8px] leading-none font-medium">{post.texto}</span>
      </span>
    </div>
  );
}

/** Tarjeta de una red tal como la muestra la tienda: encabezado, publicaciones y enlace al perfil. */
export function SocialPreviewCard({ profile, posts }) {
  const card = PLATFORM_CARDS[profile.plataforma];
  const Post = profile.plataforma === 'tiktok' ? TiktokPost : InstagramPost;
  const shownPosts = posts.slice(0, card.postCount);

  return (
    <div className="relative">
      <img src={card.mascot.src} alt="" width="800" height="800" loading="lazy" className={`absolute object-cover ${card.mascot.box}`} />
      <article aria-label={card.label} className={`rounded-[8.5px] border-3 pt-[10px] pb-[16px] ${card.theme}`}>
        <header className={`flex items-start pr-[10.4px] ${card.header}`}>
          <Icon name={profile.plataforma} className="mt-px size-4" />
          <div className={`flex-1 ${card.title}`}>
            <h3 className="text-[19.5px] leading-none font-semibold">{card.label}</h3>
            <p className={`mt-[2px] text-[6.8px] font-semibold uppercase ${card.lema}`}>{profile.lema}</p>
          </div>
          {card.arrow && <Icon name="arrow-up-right" className="size-[20.5px]" />}
        </header>
        <div className={`mt-[13.4px] grid ${card.posts}`}>
          {shownPosts.map((post) => (
            <Post key={post.imagen} post={post} />
          ))}
        </div>
        {card.caption && shownPosts[0] && (
          <p className="mt-[8px] pl-[57px] text-[9px] text-caption">{shownPosts[0].texto}</p>
        )}
        <p className={`flex items-baseline justify-between ${card.footer}`}>
          <span className="text-[10.8px] font-semibold">@{profile.usuario}</span>
          <span className="text-[9.3px] font-medium">Ver {card.label}</span>
        </p>
      </article>
    </div>
  );
}
