import { Icon } from '@/components/ui/Icon';

const ACTION_ICON = 'relative size-[17.5px] text-muted lg:top-px';
const ACTION = 'flex min-h-11 items-center gap-[5.5px] font-heading text-base leading-none hover:underline lg:text-xl';

/** Cabecera «Vista en vivo» de los wireframes 01 y P-13: «Actualizar» vuelve a cargar y «Abrir» lleva a la tienda en otra pestaña. */
export function PreviewHeader({ onRefresh, href }) {
  return (
    <div className="flex min-h-[62px] flex-wrap items-center gap-x-4 border-b-2 border-ink bg-canvas px-4 lg:flex-nowrap lg:pb-[6px] lg:gap-x-0 lg:pr-[74px] lg:pl-8">
      <h2 className="mr-auto font-heading text-base leading-none lg:text-xl">Vista en vivo</h2>
      <button type="button" onClick={onRefresh} className={ACTION}>
        <Icon name="refresh" className={ACTION_ICON} />
        Actualizar
      </button>
      <a href={href} target="_blank" rel="noopener noreferrer" className={`${ACTION} lg:ml-[125px]`}>
        <Icon name="external-link" className={ACTION_ICON} />
        Abrir
        <span className="sr-only">(se abre en otra pestaña)</span>
      </a>
    </div>
  );
}
