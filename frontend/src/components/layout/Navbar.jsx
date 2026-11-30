import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, useLocation, useMatch, useNavigate, useSearchParams } from 'react-router';
import { DROPDOWN_BOX_CLASS, DROPDOWN_LINK_CLASS } from '@/components/ui/dropdown';
import { Icon } from '@/components/ui/Icon';
import { useSite } from '@/context/SiteContext';
import { useCart } from '@/hooks/useCart';
import { useDismiss } from '@/hooks/useDismiss';
import { PRESENCE_RISE_CLASS, usePresence } from '@/hooks/usePresence';
import { SMOOTH_SCROLL_STATE } from '@/hooks/useScrollToHash';
import { BarCloseIcon, BarSearchIcon, FieldSearchIcon } from './MobileBarIcons';
import { MobileMenu } from './MobileMenu';

const LOGO = { src: '/assets/logo/vintagitozzz.svg', width: 249.15, height: 28.19 };

// Posición y subrayado de cada opción del menú medidos sobre los wireframes de 1440 px; el subrayado
// solo existe en Catálogo y Colecciones, cada uno con la altura y el largo que trae su pantalla. Las
// clases after: van solo en la opción activa: en Tailwind 4 cualquier after: crea el pseudo-elemento.
const MENU_ITEMS = {
  home: { position: 'lg:wf-cx-184.75' },
  catalog: { position: 'lg:wf-cx-516.75', underline: 'lg:after:left-[0.25px] lg:after:top-[44.5px] lg:after:w-[140px]' },
  collections: { underline: 'lg:after:-left-[2.27px] lg:after:top-[36.5px] lg:after:w-[186.5px]' },
  contact: { position: 'lg:wf-cx-1226' },
};
// Bajo lg el menú blanco no se dibuja: la hamburguesa de MobileMenu lo reemplaza.
const itemClass = 'relative font-heading leading-none whitespace-nowrap lg:text-[36px]';
const underlineClass =
  "after:absolute after:bottom-1 after:left-0 after:h-[3px] after:w-full after:bg-ink after:content-[''] lg:after:bottom-auto";
const menuLinkClass = (item, active) => {
  const { position, underline } = MENU_ITEMS[item];
  return `${itemClass} ${position} ${active ? `${underlineClass} ${underline}` : ''} lg:absolute lg:top-[35px] lg:block`;
};

/** Buscador de la barra: en el catálogo muestra la búsqueda de la URL, que es la que filtra las prendas (RF-03). */
function SearchForm({ mobileOpen, onMobileClose }) {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  useEffect(() => {
    if (mobileOpen) inputRef.current.focus();
  }, [mobileOpen]);
  const [params] = useSearchParams();
  const activeSearch = (useMatch('/catalogo') && params.get('q')) || '';
  const [query, setQuery] = useState(activeSearch);
  const [shownSearch, setShownSearch] = useState(activeSearch);
  if (shownSearch !== activeSearch) {
    setShownSearch(activeSearch);
    setQuery(activeSearch);
  }
  const submit = (event) => {
    event.preventDefault();
    navigate(`/catalogo${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`);
  };
  return (
    <form
      role="search"
      onSubmit={submit}
      className={`absolute lg:top-10 lg:wf-x-483 lg:wf-w-699 ${mobileOpen ? 'max-lg:top-[38px] max-lg:right-[123px] max-lg:left-[85px]' : 'max-lg:hidden'}`}
    >
      {/* La etiqueta envuelve al campo y su área táctil queda detrás de él: el toque alrededor también lo enfoca. */}
      <label className="tap-area isolate block after:-z-10">
        <span className="sr-only">Buscar prendas</span>
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') onMobileClose();
          }}
          className="w-full bg-paper text-ink max-lg:h-[52px] max-lg:rounded-[14px] max-lg:pr-[80px] max-lg:pl-[24px] max-lg:text-[28px] lg:h-[42px] lg:rounded-full lg:pr-14 lg:pl-5"
        />
      </label>
      <button
        type="submit"
        aria-label="Buscar"
        className="tap-area absolute flex items-center justify-center text-ink max-lg:top-[9.8px] max-lg:right-[27px] lg:-top-px lg:right-[19px] lg:size-11"
      >
        <span className="relative h-[36.7px] w-[36px] lg:hidden">
          <FieldSearchIcon />
        </span>
        <Icon name="search-header" className="max-lg:hidden lg:size-5" />
      </button>
    </form>
  );
}

// Wireframe Colección Old Money: caja de 223 × 248 colgada del borde del menú en x = 796. El triángulo cerrado baja
// 5,25 px respecto del abierto.
const DROPDOWN_CLASS = `${DROPDOWN_BOX_CLASS} absolute w-[223px] lg:top-[71px] lg:-left-[3.77px] lg:border-t-0`;

// Cada navegación, también atrás y adelante, trae otra entrada del historial y lo abierto vuelve cerrado.
function useStateUntilNavigation(initialValue) {
  const { key: locationKey } = useLocation();
  const [value, setValue] = useState(initialValue);
  const [shownLocationKey, setShownLocationKey] = useState(locationKey);
  if (shownLocationKey !== locationKey) {
    setShownLocationKey(locationKey);
    setValue(initialValue);
  }
  return [value, setValue];
}

function useCoverCollections() {
  const { data } = useSite();
  if (!data) return [];
  const styleBySlug = new Map(data.styles.map((style) => [style.slug, style]));
  return data.site.colecciones_portada.map((card) => styleBySlug.get(card.estilo)).filter(Boolean);
}

/**
 * «Colecciones» abre en todas las pantallas la lista de «Nuestras Colecciones» (pedido del 26/11/2026); sin lista que
 * mostrar lleva con desplazamiento animado a la sección del inicio. Dentro de una colección va subrayado y su
 * triángulo abre la lista de «Nuestras Colecciones», como en el wireframe Colección Old Money; el triángulo también está
 * en el inicio, sin subrayado, por pedido del responsable (cambio 37). Sin colecciones que listar (cargando, con error
 * o sin portada) el triángulo no se dibuja: el wireframe no tiene un panel vacío.
 */
function CollectionsItem() {
  const insideCollection = useMatch('/colecciones/:slug') !== null;
  const collections = useCoverCollections();
  const showsDropdown = collections.length > 0;
  const [open, setOpen] = useStateUntilNavigation(false);
  const close = useCallback(() => setOpen(false), [setOpen]);
  const toggleRef = useRef(null);
  const itemRef = useDismiss(open, close, toggleRef);
  const listId = useId();
  const { mounted, presenceProps } = usePresence(showsDropdown && open);

  return (
    <li
      ref={itemRef}
      className="group lg:absolute lg:top-[35px] lg:z-40 lg:block lg:wf-cx-890.25"
    >
      <Link
        to="/#colecciones"
        state={SMOOTH_SCROLL_STATE}
        aria-current={insideCollection ? 'page' : undefined}
        aria-expanded={showsDropdown ? open : undefined}
        aria-controls={showsDropdown ? listId : undefined}
        // Con lista para mostrar, el clic abre las opciones en vez de llevar a la sección (pedido del 26/11/2026).
        onClick={(event) => {
          if (!showsDropdown) return;
          event.preventDefault();
          setOpen(!open);
        }}
        className={`${itemClass} ${insideCollection ? `${underlineClass} ${MENU_ITEMS.collections.underline}` : ''} lg:block`}
      >
        Colecciones
      </Link>
      {showsDropdown && (
        <button
          ref={toggleRef}
          type="button"
          aria-label="Ver colecciones"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen(!open)}
          className={`flex items-center justify-center before:absolute before:-inset-x-2 before:-inset-y-[14px] before:content-[''] lg:absolute lg:left-[192.43px] lg:top-[15.25px] transition-transform ${open ? 'lg:-translate-y-[5.25px]' : 'pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 focus-visible:opacity-100'}`}
        >
          <Icon name="triangle-down" className={`h-[15.75px] w-[28.58px] transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      )}
      {mounted && (
        <ul id={listId} aria-label="Colecciones" {...presenceProps} className={`${DROPDOWN_CLASS} ${PRESENCE_RISE_CLASS}`}>
          {collections.map((style) => (
            <li key={style.slug} className="last:-mb-1">
              <Link to={`/colecciones/${style.slug}`} state={SMOOTH_SCROLL_STATE} onClick={close} className={DROPDOWN_LINK_CLASS}>
                {style.nombre}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

// Barra móvil de «01 · Home — MÓVIL» en el lienzo de 892 px: los controles van anclados al borde derecho para que una
// barra de desplazamiento clásica no los saque de la pantalla.
const barButtonClass = 'tap-area absolute flex items-center justify-center lg:hidden';
const hamburgerLineClass = 'absolute inset-x-0 h-[4px] bg-paper transition-opacity';

function MenuToggle({ open, menuId, onToggle, toggleRef }) {
  return (
    <button
      ref={toggleRef}
      type="button"
      aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
      aria-expanded={open}
      aria-controls={menuId}
      onClick={onToggle}
      className={`${barButtonClass} top-[37.4px] right-[52px] h-[49.6px] w-[77px]`}
    >
      {[3.6, 20.6, 37.6].map((top) => (
        <span key={top} aria-hidden="true" className={`${hamburgerLineClass} ${open ? 'opacity-0' : ''}`} style={{ top }} />
      ))}
      <span className={`absolute top-[0.6px] right-[4.36px] h-[48.83px] w-[60.64px] transition-opacity ${open ? '' : 'opacity-0'}`}>
        <BarCloseIcon />
      </span>
    </button>
  );
}

/** Barra superior negra (logotipo, búsqueda, carrito) y menú blanco de los wireframes de la tienda; bajo lg, hamburguesa. */
export function Navbar() {
  const { count } = useCart();
  const insideCatalog = useMatch('/catalogo') !== null;
  // Como en el pie: el contacto se queda en la página actual, con sus filtros, y baja animado hasta el pie.
  const { search } = useLocation();
  const contactLink = { search, hash: '#contacto' };
  const collections = useCoverCollections();
  const [menuOpen, setMenuOpen] = useStateUntilNavigation(false);
  const [searchOpen, setSearchOpen] = useStateUntilNavigation(false);
  const searchToggleRef = useRef(null);
  const closeSearch = () => {
    flushSync(() => setSearchOpen(false));
    searchToggleRef.current.focus();
  };
  const closeMenu = useCallback(() => setMenuOpen(false), [setMenuOpen]);
  const menuToggleRef = useRef(null);
  const barRef = useDismiss(menuOpen, closeMenu, menuToggleRef);
  const menuId = useId();
  const { mounted: menuMounted, presenceProps } = usePresence(menuOpen);

  return (
    <header className="mobile-canvas [anchor-name:--site-header]">
      <div className="bg-ink text-paper">
        <div ref={barRef} className="relative max-lg:h-[126px] lg:h-[118px]">
          <Link
            to="/"
            className={`absolute top-[38.5px] left-[36px] lg:top-[46px] lg:wf-cx-173.5 ${searchOpen ? 'max-lg:hidden' : ''}`}
          >
            <img src={LOGO.src} alt="VINTAGITOZZZ" width={LOGO.width} height={LOGO.height} className="h-auto w-[322.9px] lg:w-[249.15px]" />
          </Link>
          <SearchForm mobileOpen={searchOpen} onMobileClose={closeSearch} />
          {searchOpen ? (
            <button
              type="button"
              aria-label="Cerrar búsqueda"
              onClick={closeSearch}
              className={`${barButtonClass} top-[38px] right-[35.36px] h-[48.83px] w-[60.64px]`}
            >
              <BarCloseIcon />
            </button>
          ) : (
            <>
              <button
                type="button"
                ref={searchToggleRef}
                aria-label="Abrir búsqueda"
                onClick={() => {
                  setMenuOpen(false);
                  setSearchOpen(true);
                }}
                className={`${barButtonClass} top-[27px] right-[178px] h-[61.3px] w-[56px] transition-transform ${menuOpen ? 'translate-x-[14px]' : ''}`}
              >
                <BarSearchIcon />
              </button>
              <MenuToggle open={menuOpen} menuId={menuId} onToggle={() => setMenuOpen(!menuOpen)} toggleRef={menuToggleRef} />
            </>
          )}
          <Link
            to="/carrito"
            className="tap-area absolute top-[30px] flex items-center justify-center max-lg:hidden lg:wf-cx-1320"
          >
            <Icon name="cart-header" className="h-[51.93px] w-[55.93px]" label={`Carrito, ${count} prendas`} />
          </Link>
          {menuMounted && (
            <MobileMenu id={menuId} cartCount={count} contactLink={contactLink} collections={collections} presenceProps={presenceProps} />
          )}
        </div>
      </div>
      <nav aria-label="Principal" className="border-b-4 border-ink bg-paper max-lg:hidden lg:h-[110px]">
        <ul className="relative h-[106px]">
          <li>
            <Link to="/" state={SMOOTH_SCROLL_STATE} className={menuLinkClass('home', false)}>
              Inicio
            </Link>
          </li>
          <li>
            <Link to="/catalogo" state={SMOOTH_SCROLL_STATE} aria-current={insideCatalog ? 'page' : undefined} className={menuLinkClass('catalog', insideCatalog)}>
              Catálogo
            </Link>
          </li>
          <CollectionsItem />
          <li>
            <Link to={contactLink} state={SMOOTH_SCROLL_STATE} className={menuLinkClass('contact', false)}>
              Redes sociales
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
