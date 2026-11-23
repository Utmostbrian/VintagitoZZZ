import { DraftImage } from './DraftImage';

/**
 * Tarjeta de destacados y colecciones: foto con velo, título y acciones del wireframe («Editar · Mostrar» o «Editar · Quitar»). Sin foto
 * queda sobre fondo claro con texto oscuro, como la tarjeta vacía del wireframe.
 */
export function PresentationCard({ title, source, file, alt, children }) {
  const hasImage = Boolean(file || source);
  return (
    <li
      className={`relative flex h-26 flex-col items-center justify-end overflow-hidden rounded-(--radius-panel) px-2 pb-1.5 text-center lg:w-41 lg:shrink-0 lg:pointer-fine:pb-3 ${hasImage ? 'bg-ink text-paper' : 'bg-canvas text-strong'}`}
    >
      {hasImage && (
        <>
          <DraftImage file={file} source={source} alt={alt} width={400} height={104} sizes="(min-width: 1024px) 164px, 45vw" className="absolute inset-0 size-full object-cover" />
          <span aria-hidden="true" className="absolute inset-0 bg-ink/30" />
        </>
      )}
      <p className="relative w-full truncate text-xs font-semibold">{title}</p>
      <div className="relative flex items-center justify-center text-[0.625rem]">{children}</div>
    </li>
  );
}
