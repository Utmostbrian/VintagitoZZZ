import { useState } from 'react';
import { Link, useMatch, useNavigate, useSearchParams } from 'react-router';
import { Icon } from '@/components/ui/Icon';
import { useCart } from '@/hooks/useCart';

const LOGO = { src: '/assets/logo/vintagitozzz.svg', width: 249.15, height: 28.19 };

// Posición y subrayado de cada opción del menú medidos sobre los wireframes de 1440 px; el subrayado
// solo existe en Catálogo y Colecciones, cada uno con la altura y el largo que trae su pantalla. Las
// clases after: van solo en la opción activa: en Tailwind 4 cualquier after: crea el pseudo-elemento.
const MENU_ITEMS = {
  home: { position: 'lg:left-[10.17%]' },
  catalog: { position: 'lg:left-[31.06%]', underline: 'lg:after:left-[0.25px] lg:after:top-[44.5px] lg:after:w-[140px]' },
  collections: { position: 'lg:left-[55.54%]', underline: 'lg:after:-left-[2.27px] lg:after:top-[36.5px] lg:after:w-[186.5px]' },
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

/** «Colecciones» lleva a la sección del inicio; dentro de una colección va subrayado con el triángulo cerrado del wireframe. */
function CollectionsItem() {
  const insideCollection = useMatch('/colecciones/:slug') !== null;
  return (
    <li>
      <Link
        to="/#colecciones"
        aria-current={insideCollection ? 'page' : undefined}
        className={menuLinkClass('collections', insideCollection)}
      >
        Colecciones
        {insideCollection && (
          <Icon
            name="triangle-down"
            className="ml-2 h-[15.75px] w-[28.58px] lg:absolute lg:top-[14.25px] lg:left-[192.43px] lg:ml-0"
          />
        )}
      </Link>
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
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4 lg:h-[118px] lg:flex-nowrap lg:items-start lg:gap-0 lg:pt-0 lg:pr-[92.07px] lg:pb-0 lg:pl-[49px]">
          <Link to="/" className="shrink-0 lg:mt-[46px]">
            <img src={LOGO.src} alt="VINTAGITOZZZ" width={LOGO.width} height={LOGO.height} className="h-auto w-44 lg:w-[249.15px]" />
          </Link>
          <SearchForm />
          <Link
            to="/carrito"
            className="relative ml-auto flex shrink-0 items-center justify-center before:absolute before:-inset-[3px] before:content-[''] lg:mt-[30px] lg:ml-0"
          >
            <Icon name="cart-header" className="h-[38px] w-[41px] lg:h-[51.93px] lg:w-[55.93px]" label={`Carrito, ${count} prendas`} />
            {count > 0 && (
              <span aria-hidden="true" className="absolute -top-1 -right-1 flex size-6 items-center justify-center rounded-full bg-paper text-sm font-bold text-ink">
                {count}
              </span>
            )}
          </Link>
        </div>
      </div>
      <nav aria-label="Principal" className="border-b-4 border-ink bg-paper">
        <ul className="relative mx-auto flex max-w-[1440px] flex-wrap items-center justify-center gap-x-5 px-4 py-2 lg:block lg:h-[106px] lg:p-0">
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
