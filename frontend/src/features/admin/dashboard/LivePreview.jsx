import { useState } from 'react';
import { Icon } from '@/components/ui/Icon';

const STORE_HOME = '/';

/** «Vista en vivo»: la tienda pública dentro del panel; «Actualizar» vuelve a montar el iframe. */
export function LivePreview() {
  const [version, setVersion] = useState(0);
  return (
    <section aria-label="Vista en vivo" className="overflow-hidden rounded-card border-2 border-ink bg-paper">
      <div className="flex min-h-[60px] flex-wrap items-center gap-x-4 md:gap-x-6 border-b-2 border-ink px-4 md:px-8">
        <h2 className="mr-auto font-heading text-base md:text-xl">Vista en vivo</h2>
        <button
          type="button"
          onClick={() => setVersion((value) => value + 1)}
          className="flex min-h-11 items-center gap-1 font-heading text-base md:text-xl hover:underline"
        >
          <Icon name="refresh" className="size-5" />
          Actualizar
        </button>
        <a href={STORE_HOME} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center gap-1 font-heading text-base md:text-xl hover:underline md:ml-24">
          <Icon name="external-link" className="size-5" />
          Abrir
          <span className="sr-only">(se abre en otra pestaña)</span>
        </a>
      </div>
      <iframe key={version} src={STORE_HOME} title="Vista en vivo de la tienda" className="block h-[420px] w-full lg:h-[556px]" />
    </section>
  );
}
