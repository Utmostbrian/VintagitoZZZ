import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router';
import { Icon } from '@/components/ui/Icon';
import { useSite } from '@/context/SiteContext';
import { useCart } from '@/hooks/useCart';

const linkClass = ({ isActive }) =>
  `font-heading text-xl md:text-[2.2rem] leading-none underline-offset-[0.35em] ${isActive ? 'underline decoration-[3px]' : 'hover:underline'}`;

function SearchForm({ className = '' }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const submit = (event) => {
    event.preventDefault();
    navigate(`/catalogo${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`);
  };
  return (
    <form role="search" onSubmit={submit} className={`relative ${className}`}>
      <label htmlFor="site-search" className="sr-only">
        Buscar prendas
      </label>
      <input
        id="site-search"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="h-11 w-full rounded-full bg-paper pr-14 pl-5 text-ink"
      />
      <button type="submit" aria-label="Buscar" className="absolute inset-y-0 right-1 flex w-11 items-center justify-center text-ink">
        <Icon name="search" className="size-5" />
      </button>
    </form>
  );
}

function CollectionsMenu() {
  const { data } = useSite();
  const [open, setOpen] = useState(false);
  const styles = data?.styles ?? [];
  return (
    <li className="relative" onMouseLeave={() => setOpen(false)}>
      <div className="flex items-center gap-2">
        <NavLink to="/colecciones" className={linkClass}>
          Colecciones
        </NavLink>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="collections-menu"
          aria-label="Ver colecciones"
          onClick={() => setOpen((value) => !value)}
          className="flex size-11 items-center justify-center"
        >
          <Icon name="chevron-down" className="size-6" />
        </button>
      </div>
      {open && (
        <ul id="collections-menu" className="absolute top-full left-0 z-40 min-w-56 border-2 border-ink bg-paper py-2">
          {styles.map((style) => (
            <li key={style._id}>
              <Link
                to={`/colecciones/${style.slug}`}
                onClick={() => setOpen(false)}
                className="block px-5 py-3 font-heading text-xl hover:bg-canvas"
              >
                {style.nombre}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

/** Barra superior negra (logotipo, búsqueda, carrito) y menú blanco de los wireframes P-01 a P-07. */
export function Navbar() {
  const { count } = useCart();
  return (
    <header>
      <div className="bg-ink text-paper">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4 md:h-[118px] md:flex-nowrap md:px-12 md:py-0">
          <Link to="/" className="font-display text-2xl leading-none tracking-tight md:text-[2.4rem]">
            VINTAGITOZZZ
          </Link>
          <SearchForm className="order-last w-full md:order-none md:mx-auto md:w-[698px]" />
          <Link to="/carrito" className="relative ml-auto flex size-12 items-center justify-center md:ml-0 md:size-16">
            <Icon name="shopping-cart" className="size-9 md:size-14" label={`Carrito, ${count} prendas`} />
            {count > 0 && (
              <span aria-hidden="true" className="absolute -top-1 -right-1 flex size-6 items-center justify-center rounded-full bg-paper text-sm font-bold text-ink">
                {count}
              </span>
            )}
          </Link>
        </div>
      </div>
      <nav aria-label="Principal" className="border-b-4 border-ink bg-paper">
        <ul className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 overflow-x-auto px-4 py-4 md:h-[107px] md:justify-around md:py-0">
          <li>
            <NavLink to="/" end className={linkClass}>
              Inicio
            </NavLink>
          </li>
          <li>
            <NavLink to="/catalogo" className={linkClass}>
              Catálogo
            </NavLink>
          </li>
          <CollectionsMenu />
          <li>
            <a href="#contacto" className={linkClass({ isActive: false })}>
              Contacto
            </a>
          </li>
        </ul>
      </nav>
    </header>
  );
}
