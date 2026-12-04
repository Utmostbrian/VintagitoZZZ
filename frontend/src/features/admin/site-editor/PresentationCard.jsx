import { DraftImage } from './DraftImage';

/**
 * Tarjeta de destacados y colecciones: foto con velo, título y acciones del wireframe («Editar · Mostrar» o «Editar · Quitar»). Sin foto
 * queda sobre fondo claro con texto oscuro, como la tarjeta vacía del wireframe. El resto de las props va al li (arrastre).
 */
export function PresentationCard({ title, source, file, alt, children, ...itemProps }) {
  const hasImage = Boolean(file || source);
  return (
    <li
      {...itemProps}
      className={`relative flex h-26 flex-col items-center justify-end overflow-hidden rounded-md px-2 pb-1.5 text-center lg:h-auto lg:aspect-[164/104] lg:pointer-fine:pb-2.5 ${hasImage ? 'bg-ink text-paper' : 'bg-canvas text-strong'}`}
    >
      {hasImage && (
        <>
          <DraftImage file={file} source={source} alt={alt} width={400} height={104} sizes="(min-width: 1024px) 16vw, 45vw" className="absolute inset-0 size-full object-cover" />
          <span aria-hidden="true" className="absolute inset-0 bg-ink/30" />
        </>
      )}
      <p className="relative mb-px w-full truncate text-xs font-semibold">{title}</p>
      <div className="relative flex items-center justify-center text-[0.625rem]">{children}</div>
    </li>
  );
}
