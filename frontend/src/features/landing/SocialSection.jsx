import { useId } from 'react';
import { Link, useLocation } from 'react-router';
import { Icon } from '@/components/ui/Icon';
import { ResponsiveImage } from '@/components/ui/ResponsiveImage';
import { AsyncStatus } from '@/components/ui/AsyncStatus';
import { productHref } from '@/features/catalog/productLink';
import { useAsync } from '@/hooks/useAsync';
import { listSocialPosts } from '@/services/siteService';

// Presentación de cada red en el wireframe Home. Desde lg, las dos tarjetas reparten el ancho en la proporción del SVG
// (644 y 652 px) y crecen con la ventana; el gato se ubica respecto de la esquina de la tarjeta y las fotos tienen
// esquinas rectas. Instagram baja 4 px para terminar a la misma altura que TikTok.
const PLATFORM_CARDS = {
  instagram: {
    label: 'Instagram',
    mascot: { src: '/assets/mascot/pose5.webp', size: 149, place: 'left-4 w-28 md:left-10 md:w-[149px] lg:-top-[110px] lg:left-[3px]' },
    postCount: 3,
    box: 'lg:mt-[4px]',
    theme: 'rounded-[14px] border-4 border-ink bg-paper text-social-ink lg:px-[16px] lg:pt-[15px]',
    header: 'lg:h-[73px] lg:pl-[8px]',
    icon: 'lg:size-[22.5px]',
    lema: 'lg:mt-[2.25px]',
    caption: 'text-social-caption',
    divider: 'border-social-divider',
    footer: 'lg:h-[59px] lg:pl-[4px] lg:pr-[50px]',
  },
  tiktok: {
    label: 'TikTok',
    mascot: { src: '/assets/mascot/pose13.webp', size: 125, place: 'right-4 w-24 md:right-10 md:w-[125px] lg:-top-[104px] lg:right-[31px]' },
    postCount: 2,
    box: '',
    theme: 'rounded-(--radius-card) bg-ink text-paper lg:pt-[21px] lg:pr-[31px] lg:pl-[21px]',
    header: 'lg:h-[75px] lg:pl-[6px]',
    icon: 'lg:h-[23.75px] lg:w-5',
    lema: 'lg:mt-[3.25px]',
    caption: 'text-social-caption-dark',
    footer: 'lg:mt-auto lg:h-[63px] lg:pr-[49px]',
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

function InstagramPosts({ posts, captionClass }) {
  return (
    <>
      <ul className="grid grid-cols-3 gap-[5px]">
        {posts.map((post) => (
          <li key={post.imagen}>
            <PostLink post={post} className="block aspect-[198/244] overflow-hidden">
              <ResponsiveImage source={post.imagen} alt={post.titulo ?? post.texto} width={198} height={244} sizes="(min-width: 1024px) 15vw, 200px" className="size-full object-cover" />
            </PostLink>
          </li>
        ))}
      </ul>
      {posts[0] && (
        <p className="mt-3 flex items-center gap-3 text-[0.8125rem] lg:mt-[12px] lg:text-[13.4px] lg:gap-[14px] lg:pl-[5px]">
          <Icon name="heart" className="size-5" />
          <Icon name="message-circle" className="size-5" />
          <span className={captionClass}>{posts[0].texto}</span>
        </p>
      )}
    </>
  );
}

function TiktokPosts({ posts }) {
  return (
    <ul className="grid grid-cols-2 gap-1">
      {posts.map((post) => (
        <li key={post.imagen}>
          <PostLink post={post} className="relative block aspect-[298/292] overflow-hidden">
            <ResponsiveImage source={post.imagen} alt={post.titulo ?? post.texto} width={298} height={292} sizes="(min-width: 1024px) 22vw, 300px" className="size-full object-cover" />
            <span className="absolute top-3 right-3.5 flex size-10 items-center justify-center rounded-full bg-social-ink text-paper">
              <Icon name="play" className="size-3.5 lg:size-[17px] lg:translate-x-[2px]" />
            </span>
            <span className="absolute inset-x-0 bottom-0 flex flex-col bg-linear-to-b from-transparent to-ink/85 px-[17px] pt-10 pb-3 text-left lg:pb-[11.25px] text-paper">
              {post.titulo && <span className="text-lg leading-tight font-medium md:text-2xl lg:text-[25.5px]">{post.titulo}</span>}
              <span className="text-[0.8125rem] text-social-caption-dark lg:text-[12.2px]">{post.texto}</span>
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
    <li className={`relative pt-24 md:pt-32 lg:pt-0 ${card.box}`}>
      <img
        src={card.mascot.src}
        alt=""
        width={card.mascot.size}
        height={card.mascot.size}
        loading="lazy"
        className={`absolute top-0 z-10 aspect-square ${card.mascot.place}`}
      />
      <article className={`relative flex h-full flex-col gap-4 p-4 text-left md:p-6 lg:gap-0 lg:pb-0 ${card.theme}`}>
        <header className={`flex items-center gap-3 lg:items-start lg:gap-[17px] ${card.header}`}>
          <Icon name={profile.plataforma} className={`size-8 lg:mt-[8.25px] ${card.icon}`} />
          <div className="flex-1">
            <h3 className="font-heading text-2xl leading-none md:text-[34px] lg:mt-[1.5px] lg:text-[31.25px] lg:tracking-[0.05em]">{card.label}</h3>
            <p className={`text-[0.6875rem] tracking-wide uppercase lg:text-[10.5px] lg:font-medium lg:tracking-normal ${card.lema} ${card.caption}`}>{profile.lema}</p>
          </div>
          <a
            href={profile.url}
            {...EXTERNAL_LINK}
            aria-label={`Abrir ${card.label} de @${profile.usuario}`}
            className="flex size-11 items-center justify-center lg:mt-px lg:-mr-[4.5px]"
          >
            <Icon name="arrow-up-right" className="size-7 lg:size-[25.5px]" />
          </a>
        </header>
        {posts.status === 'success' && <Posts posts={shownPosts} captionClass={card.caption} />}
        {card.divider && <hr className={`lg:mt-auto ${card.divider}`} />}
        <a
          href={profile.url}
          {...EXTERNAL_LINK}
          className={`flex min-h-11 items-center justify-between gap-3 lg:items-baseline lg:pt-[14px] ${card.footer}`}
        >
          <span className="font-bold md:text-[17px] lg:text-[16.25px]">@{profile.usuario}</span>
          <span className="lg:text-[14.4px] lg:font-medium">Ver {card.label}</span>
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
    <section id="redes" aria-labelledby={titleId} className="flex scroll-mt-24 flex-col items-center px-4 py-16 text-center lg:px-0 lg:pt-[65px] lg:pb-[81px]">
      <h2 id={titleId} className="flex flex-col items-center font-heading leading-none lg:relative lg:self-start lg:wf-cx-745.75">
        <span className="text-2xl md:text-[50px]">Ven y siguenos en</span>
        <span className="text-4xl md:text-[70px] lg:-mt-[14px]">¡Nuestras Redes!</span>
      </h2>
      <AsyncStatus status={posts.status} errorText="No pudimos cargar las publicaciones." />
      <ul className="mt-6 grid w-full max-w-page gap-8 lg:mt-[44px] lg:mr-[39px] lg:ml-[64px] lg:w-auto lg:max-w-none lg:self-stretch lg:grid-cols-[644fr_652fr] lg:gap-x-[41px]">
        {shownProfiles.map((profile) => (
          <SocialCard key={profile.plataforma} profile={profile} posts={posts} />
        ))}
      </ul>
    </section>
  );
}
