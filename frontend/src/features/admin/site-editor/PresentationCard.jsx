import { DraftImage } from './DraftImage';

/** Tarjeta con foto, título encima y acciones «Editar · Quitar» (destacados y colecciones). */
export function PresentationCard({ title, source, file, alt, dimmed = false, children }) {
  return (
    <li className={`relative flex h-[104px] flex-col items-center justify-end overflow-hidden rounded-(--radius-panel) bg-ink text-paper ${dimmed ? 'opacity-60' : ''}`}>
      <DraftImage file={file} source={source} alt={alt} width={400} height={104} sizes="(min-width: 1024px) 164px, 45vw" className="absolute inset-0 size-full object-cover" />
      <div className="relative w-full bg-linear-to-t from-ink/80 via-ink/50 to-transparent px-2 pt-6 text-center">
        <p className="truncate text-sm font-semibold">{title}</p>
        <div className="flex items-center justify-center text-xs">{children}</div>
      </div>
    </li>
  );
}
