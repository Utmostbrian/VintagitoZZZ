import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useMatch, useNavigate, useSearchParams } from 'react-router';
import { Icon } from '@/components/ui/Icon';
import { useSite } from '@/context/SiteContext';
import { useCart } from '@/hooks/useCart';

const LOGO = { src: '/assets/logo/vintagitozzz.svg', width: 249.15, height: 28.19 };

// Posición y subrayado de cada opción del menú medidos sobre los wireframes de 1440 px; el subrayado
// solo existe en Catálogo y Colecciones, cada uno con la altura y el largo que trae su pantalla. Las
// clases after: van solo en la opción activa: en Tailwind 4 cualquier after: crea el pseudo-elemento.
const MENU_ITEMS = {
  home: { position: 'lg:left-[10.17%]' },
  catalog: { position: 'lg:left-[31.06%]', underline: 'lg:after:left-[0.25px] lg:after:top-[44.5px] lg:after:w-[140px]' },
  collections: { underline: 'lg:after:-left-[2.27px] lg:after:top-[36.5px] lg:after:w-[186.5px]' },
  contact: { position: 'lg:left-[80.04%]' },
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
      className="relative order-last w-full lg:order-none lg:mt-10 lg:mr-[calc(110/1298.93*100%)] lg:ml-[calc(184.86/1298.93*100%)] lg:max-w-[699px] lg:flex-1"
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

// Wireframe Colección Old Money: caja de 223 × 248 colgada del borde del menú en x = 796, filas de 62 px
// y la fila bajo el puntero o el foco en negro. El triángulo cerrado baja 5,25 px respecto del abierto.
// Bajo lg la opción no posiciona la lista: se centra en el menú a todo el ancho y no se sale de la pantalla.
const DROPDOWN_CLASS =
  'absolute top-full left-1/2 z-20 w-[223px] -translate-x-1/2 border-4 border-ink bg-paper lg:top-[71px] lg:-left-[3.77px] lg:translate-x-0 lg:border-t-0';
const DROPDOWN_LINK_CLASS =
  'relative -mx-1 flex h-[62px] items-center justify-center font-sans text-[31px] leading-none hover:bg-ink hover:text-paper focus-visible:bg-ink focus-visible:text-paper lg:pl-2';

function useCoverCollections() {
  const { data } = useSite();
  if (!data) return [];
  const styleBySlug = new Map(data.styles.map((style) => [style.slug, style]));
  return data.site.colecciones_portada.map((card) => styleBySlug.get(card.estilo)).filter(Boolean);
}

// Cierra el desplegable al tocar o enfocar fuera de él; Escape además devuelve el foco al triángulo.
function useDismiss(open, close, toggleRef) {
  const containerRef = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const closeOutside = (event) => {
      if (!containerRef.current?.contains(event.target)) close();
    };
    const closeOnEscape = (event) => {
      if (event.key !== 'Escape') return;
      close();
      toggleRef.current?.focus();
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open, close, toggleRef]);
  return containerRef;
}

/**
 * «Colecciones» lleva a la sección del inicio. Dentro de una colección va subrayado y su triángulo abre la lista de
 * «Nuestras Colecciones», como en el wireframe Colección Old Money.
 */
function CollectionsItem() {
  const insideCollection = useMatch('/colecciones/:slug') !== null;
  const collections = useCoverCollections();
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

  return (
    <li
      ref={itemRef}
      className="flex items-center lg:absolute lg:top-[35px] lg:left-[55.54%] lg:block"
    >
      <Link
        to="/#colecciones"
        aria-current={insideCollection ? 'page' : undefined}
        className={`${itemClass} ${insideCollection ? `${underlineClass} ${MENU_ITEMS.collections.underline}` : ''} inline-flex min-h-11 items-center lg:block lg:min-h-0`}
      >
        Colecciones
      </Link>
      {insideCollection && (
        <button
          ref={toggleRef}
          type="button"
          aria-label="Ver colecciones"
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen(!open)}
          className={`relative flex size-11 items-center justify-center before:absolute before:-inset-x-2 before:-inset-y-[14px] before:content-[''] lg:absolute lg:left-[192.43px] lg:size-auto ${open ? 'lg:top-[10px]' : 'lg:top-[15.25px]'}`}
        >
          <Icon name="triangle-down" className={`h-[15.75px] w-[28.58px] ${open ? 'rotate-180' : ''}`} />
        </button>
      )}
      {open && (
        <ul id={listId} aria-label="Colecciones" className={DROPDOWN_CLASS}>
          {collections.map((style) => (
            <li key={style.slug} className="last:-mb-1">
              <Link to={`/colecciones/${style.slug}`} onClick={close} className={DROPDOWN_LINK_CLASS}>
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
  return (
    <header>
      <div className="bg-ink text-paper">
        <div className="mx-auto flex max-w-canvas flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4 lg:h-[118px] lg:flex-nowrap lg:items-start lg:gap-0 lg:pt-0 lg:pr-[92.07px] lg:pb-0 lg:pl-[49px]">
          <Link to="/" className="shrink-0 lg:mt-[46px]">
            <img src={LOGO.src} alt="VINTAGITOZZZ" width={LOGO.width} height={LOGO.height} className="h-auto w-44 lg:w-[249.15px]" />
          </Link>
          <SearchForm />
          <Link
            to="/carrito"
            className="relative ml-auto flex shrink-0 items-center justify-center before:absolute before:-inset-[3px] before:content-[''] lg:mt-[30px] lg:ml-0"
          >
            <Icon name="cart-header" className="h-[38px] w-[41px] lg:h-[51.93px] lg:w-[55.93px]" label={`Carrito, ${count} prendas`} />
          </Link>
        </div>
      </div>
      <nav aria-label="Principal" className="border-b-4 border-ink bg-paper">
        <ul className="relative mx-auto flex max-w-canvas flex-wrap items-center justify-center gap-x-5 px-4 py-2 lg:block lg:h-[106px] lg:p-0">
          <li>
            <Link to="/" className={menuLinkClass('home', false)}>
              Inicio
            </Link>
          </li>
          <li>
            <Link to="/catalogo" aria-current={insideCatalog ? 'page' : undefined} className={menuLinkClass('catalog', insideCatalog)}>
              Catálogo
            </Link>
          </li>
          <CollectionsItem />
          <li>
            <a href="#contacto" className={menuLinkClass('contact', false)}>
              Contacto
            </a>
          </li>
        </ul>
      </nav>
    </header>
  );
}
