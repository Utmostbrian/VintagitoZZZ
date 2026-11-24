// Presentación de cada red en la vista en vivo del wireframe P-13 (cajas medidas en el SVG).
export const PLATFORM_CARDS = {
  instagram: {
    label: 'Instagram',
    postCount: 3,
    theme: 'border-ink bg-paper text-ink-soft',
    lema: 'text-caption',
    header: 'pl-[13px]',
    title: 'relative -top-[2px] ml-3',
    posts: 'grid-cols-3 gap-[3.3px] pr-[11.8px] pl-[9.3px]',
    footer: 'mt-[20px] pl-[12.6px] pr-[46px]',
    caption: true,
    mascot: { src: '/assets/mascot/pose5.webp', box: '-top-[62px] left-px h-[62px] w-[99px] object-[50%_46%]' },
  },
  tiktok: {
    label: 'TikTok',
    postCount: 2,
    theme: 'border-ink bg-ink text-paper',
    lema: 'text-caption-dark',
    header: 'pl-[17.6px]',
    title: 'relative -top-[3px] ml-[9.6px]',
    posts: 'grid-cols-2 gap-[5.3px] pr-[9.3px] pl-[11.8px]',
    footer: 'mt-[10px] pl-[15.1px] pr-[42px]',
    arrow: true,
    mascot: { src: '/assets/mascot/pose13.webp', box: '-top-[76px] right-[3px] h-[76px] w-[83px] object-top' },
  },
};

export const isPreviewPlatform = (platform) => Boolean(PLATFORM_CARDS[platform]);
