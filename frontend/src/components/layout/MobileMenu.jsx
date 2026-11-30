import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, useMatch } from 'react-router';
import { Icon } from '@/components/ui/Icon';
import { PRESENCE_FADE_CLASS, PRESENCE_RISE_CLASS } from '@/hooks/usePresence';
import { SMOOTH_SCROLL_STATE } from '@/hooks/useScrollToHash';

// Medidas del lienzo de 892 px de «01 · Home _ Hamburguesa — MÓVIL»: filas cada 128 px con la primera de 136 y el
// texto a 61 px del borde; el submenú de «Hamburguesa Colecciones» baja cada 139 px bajo una franja recta.
const rowClass = 'flex h-[128px] items-center px-[61px] first:h-[136px]';
const rowLinkClass = 'flex size-full items-center justify-between font-heading text-[57px] leading-none';
const currentRowClass = 'bg-paper text-ink';

/** Triángulo del wireframe: el del set apunta hacia abajo y se gira dentro de una caja de 24 px de ancho. */
function SideTriangle({ direction }) {
  return (
    <span className="flex w-[24px] justify-center">
      <Icon name="triangle-down" className={`h-[24px] w-[44.2px] shrink-0 ${direction === 'left' ? 'rotate-90' : '-rotate-90'}`} />
    </span>
  );
}

function MenuRow({ current, children }) {
  return <li className={`${rowClass} ${current ? currentRowClass : ''}`}>{children}</li>;
}

function CollectionsSubmenu({ collections, onBack, backRef }) {
  return (
    <div className={PRESENCE_RISE_CLASS}>
      <button
        ref={backRef}
        type="button"
        aria-label="Colecciones, volver al menú"
        onClick={onBack}
        className={`flex h-[136px] w-full items-center gap-[33px] pl-[24px] font-heading [--radius-button:0px] text-[57px] leading-none ${currentRowClass}`}
      >
        <SideTriangle direction="left" />
        Colecciones
      </button>
      <ul aria-label="Colecciones">
        {collections.map((style) => (
          <li key={style.slug} className="flex h-[139px] items-center px-[61px]">
            <Link to={`/colecciones/${style.slug}`} state={SMOOTH_SCROLL_STATE} className="flex size-full items-center font-heading text-[61.5px] leading-none">
              {style.nombre}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Menú de la hamburguesa bajo lg: tapa la página desde el borde de la barra. Marca en blanco la página actual y
 * «Colecciones» cambia la lista por las colecciones de portada; sin ellas lleva a la sección del inicio.
 */
export function MobileMenu({ id, cartCount, contactLink, collections, presenceProps }) {
  const [view, setView] = useState('menu');
  const collectionsButtonRef = useRef(null);
  const backRef = useRef(null);
  // El foco sigue al cambio de vista: entra al botón de volver y regresa a «Colecciones».
  const showView = (nextView, focusRef) => {
    flushSync(() => setView(nextView));
    focusRef.current.focus();
  };
  const atHome = useMatch('/') !== null;
  const atCatalog = useMatch('/catalogo') !== null;
  const atCart = useMatch('/carrito') !== null;
  const atCollection = useMatch('/colecciones/:slug') !== null;

  return (
    <nav
      id={id}
      aria-label="Menú"
      {...presenceProps}
      className={`absolute inset-x-0 top-full z-50 bg-ink pt-[3px] text-paper lg:hidden ${PRESENCE_FADE_CLASS} ${view === 'collections' ? 'pb-[44px]' : 'pb-[48px]'}`}
    >
      {view === 'collections' ? (
        <CollectionsSubmenu collections={collections} backRef={backRef} onBack={() => showView('menu', collectionsButtonRef)} />
      ) : (
        <ul className={PRESENCE_RISE_CLASS}>
          <MenuRow current={atHome}>
            <Link to="/" state={SMOOTH_SCROLL_STATE} aria-current={atHome ? 'page' : undefined} className={rowLinkClass}>
              Inicio
            </Link>
          </MenuRow>
          <MenuRow current={atCatalog}>
            <Link to="/catalogo" state={SMOOTH_SCROLL_STATE} aria-current={atCatalog ? 'page' : undefined} className={rowLinkClass}>
              Catálogo
              <SideTriangle direction="right" />
            </Link>
          </MenuRow>
          <MenuRow current={atCollection}>
            {collections.length > 0 ? (
              <button
                ref={collectionsButtonRef}
                type="button"
                onClick={() => showView('collections', backRef)}
                className={`${rowLinkClass} text-left`}
              >
                Colecciones
                <SideTriangle direction="right" />
              </button>
            ) : (
              <Link to="/#colecciones" state={SMOOTH_SCROLL_STATE} className={rowLinkClass}>
                Colecciones
              </Link>
            )}
          </MenuRow>
          <MenuRow current={atCart}>
            <Link to="/carrito" aria-label={`Carrito, ${cartCount} prendas`} aria-current={atCart ? 'page' : undefined} className={rowLinkClass}>
              Carrito
            </Link>
          </MenuRow>
          <MenuRow current={false}>
            <Link to={contactLink} state={SMOOTH_SCROLL_STATE} className={rowLinkClass}>
              Contacto
            </Link>
          </MenuRow>
        </ul>
      )}
    </nav>
  );
}
