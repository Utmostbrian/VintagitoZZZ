import { useCallback, useId, useRef, useState } from 'react';
import { Link, useLocation, useMatch, useNavigate, useSearchParams } from 'react-router';
import { DROPDOWN_BOX_CLASS, DROPDOWN_LINK_CLASS } from '@/components/ui/dropdown';
import { Icon } from '@/components/ui/Icon';
import { useSite } from '@/context/SiteContext';
import { useCart } from '@/hooks/useCart';
import { useDismiss } from '@/hooks/useDismiss';
import { PRESENCE_FADE_CLASS, usePresence } from '@/hooks/usePresence';
import { SMOOTH_SCROLL_STATE } from '@/hooks/useScrollToHash';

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
const itemClass = 'relative font-heading text-xl leading-none whitespace-nowrap lg:text-[36px]';
const underlineClass =
  "after:absolute after:bottom-1 after:left-0 after:h-[3px] after:w-full after:bg-ink after:content-[''] lg:after:bottom-auto";
const menuLinkClass = (item, active) => {
  const { position, underline } = MENU_ITEMS[item];
  return `${itemClass} ${position} ${active ? `${underlineClass} ${underline}` : ''} inline-flex min-h-11 items-center lg:absolute lg:top-[35px] lg:block lg:min-h-0`;
};

/** Buscador de la barra: en el catálogo muestra la búsqueda de la URL, que es la que filtra las prendas (RF-03). */
function SearchForm() {
  const navigate = useNavigate();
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
      className="relative order-last w-full lg:absolute lg:top-10 lg:order-none lg:wf-x-483 lg:wf-w-699"
    >
      <label htmlFor="site-search" className="sr-only">
        Buscar prendas
      </label>
      <input
        id="site-search"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="h-[42px] w-full rounded-full bg-paper pr-14 pl-5 text-ink"
      />
      <button
        type="submit"
        aria-label="Buscar"
        className="absolute -top-px right-[19px] flex size-11 items-center justify-center text-ink"
      >
        <Icon name="search-header" className="size-5" />
      </button>
    </form>
  );
}

// Wireframe Colección Old Money: caja de 223 × 248 colgada del borde del menú en x = 796. El triángulo cerrado baja
// 5,25 px respecto del abierto. Bajo lg la opción no posiciona la lista: se centra en el menú a todo el ancho y no se
// sale de la pantalla.
const DROPDOWN_CLASS = `${DROPDOWN_BOX_CLASS} absolute top-full left-1/2 w-[223px] -translate-x-1/2 lg:top-[71px] lg:-left-[3.77px] lg:translate-x-0 lg:border-t-0`;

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
  const { key: locationKey } = useLocation();
  const [open, setOpen] = useState(false);
  // Cada navegación, también atrás y adelante, trae otra entrada del historial y el desplegable vuelve cerrado.
  const [shownLocationKey, setShownLocationKey] = useState(locationKey);
  if (shownLocationKey !== locationKey) {
    setShownLocationKey(locationKey);
    setOpen(false);
  }
  const close = useCallback(() => setOpen(false), []);
  const toggleRef = useRef(null);
  const itemRef = useDismiss(open, close, toggleRef);
  const listId = useId();
  const { mounted, presenceProps } = usePresence(showsDropdown && open);

  return (
    <li
      ref={itemRef}
      className="group flex items-center lg:absolute lg:top-[35px] lg:z-40 lg:block lg:wf-cx-890.25"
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
        className={`${itemClass} ${insideCollection ? `${underlineClass} ${MENU_ITEMS.collections.underline}` : ''} inline-flex min-h-11 items-center lg:block lg:min-h-0`}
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
          className={`relative flex size-11 items-center justify-center before:absolute before:-inset-x-2 before:-inset-y-[14px] before:content-[''] lg:absolute lg:left-[192.43px] lg:top-[15.25px] lg:size-auto transition-transform ${open ? 'lg:-translate-y-[5.25px]' : 'pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 focus-visible:opacity-100'}`}
        >
          <Icon name="triangle-down" className={`h-[15.75px] w-[28.58px] transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      )}
      {mounted && (
        <ul id={listId} aria-label="Colecciones" {...presenceProps} className={`${DROPDOWN_CLASS} ${PRESENCE_FADE_CLASS}`}>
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

/** Barra superior negra (logotipo, búsqueda, carrito) y menú blanco de los wireframes de la tienda. */
export function Navbar() {
  const { count } = useCart();
  const insideCatalog = useMatch('/catalogo') !== null;
  // Como en el pie: el contacto se queda en la página actual, con sus filtros, y baja animado hasta el pie.
  const { search } = useLocation();
  return (
    <header>
      <div className="bg-ink text-paper">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4 lg:relative lg:block lg:h-[118px] lg:p-0">
          <Link to="/" className="shrink-0 lg:absolute lg:top-[46px] lg:wf-cx-173.5">
            <img src={LOGO.src} alt="VINTAGITOZZZ" width={LOGO.width} height={LOGO.height} className="h-auto w-44 lg:w-[249.15px]" />
          </Link>
          <SearchForm />
          <Link
            to="/carrito"
            className="relative ml-auto flex shrink-0 items-center justify-center before:absolute before:-inset-[3px] before:content-[''] lg:absolute lg:top-[30px] lg:wf-cx-1320"
          >
            <Icon name="cart-header" className="h-[38px] w-[41px] lg:h-[51.93px] lg:w-[55.93px]" label={`Carrito, ${count} prendas`} />
          </Link>
        </div>
      </div>
      <nav aria-label="Principal" className="border-b-4 border-ink bg-paper lg:h-[110px]">
        <ul className="relative flex flex-wrap items-center justify-center gap-x-5 px-4 py-2 lg:block lg:h-[106px] lg:p-0">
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
            <Link to={{ search, hash: '#contacto' }} state={SMOOTH_SCROLL_STATE} className={menuLinkClass('contact', false)}>
              Redes sociales
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
