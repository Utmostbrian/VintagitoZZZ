import { useId } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { Icon } from '@/components/ui/Icon';
import { useAuth } from '@/context/AuthContext';
import { ProfileMenu } from './ProfileMenu';
import { ADMIN_SECTIONS, sectionsForRole } from './sections';

function currentSectionLabel(pathname) {
  const segment = pathname.replace(/^\/admin\/?/, '').split('/')[0];
  return ADMIN_SECTIONS.find((section) => section.path === segment)?.label ?? 'Inicio';
}

/**
 * Menú lateral del wireframe: columna negra de 224 px en escritorio. En anchos menores las mismas
 * piezas se reordenan en una franja horizontal bajo la barra superior, sin menú desplegable.
 */
function Sidebar({ sections, onSignOut }) {
  return (
    <nav
      aria-label="Panel"
      className="flex items-center overflow-x-auto bg-ink text-paper lg:sticky lg:top-[88px] lg:h-[calc(var(--viewport-height)-88px)] lg:flex-col lg:items-stretch lg:justify-between lg:overflow-visible lg:pt-[63px] lg:pb-[30px]"
    >
      <ul className="flex lg:block lg:space-y-2.5">
        {sections.map((section) => (
          <li key={section.path}>
            <NavLink
              to={section.path ? `/admin/${section.path}` : '/admin'}
              end={section.path === ''}
              className={({ isActive }) =>
                `flex h-11 items-center gap-3 border-2 px-4 font-heading text-[0.95rem] whitespace-nowrap lg:-ml-0.5 lg:w-[231px] lg:pl-[26px] ${isActive ? 'border-paper bg-canvas text-ink' : 'border-transparent hover:bg-strong'}`
              }
            >
              <Icon name={section.icon} className="size-5" />
              {section.label}
            </NavLink>
          </li>
        ))}
      </ul>
      <button type="button" onClick={onSignOut} className="min-h-11 shrink-0 px-4 font-heading text-sm whitespace-nowrap uppercase hover:underline lg:self-start lg:pl-[58px]">
        Cerrar sesión
      </button>
    </nav>
  );
}

/** Buscador de la barra superior: la búsqueda se resuelve en Inventario con ?q=. */
function StoreSearch() {
  const navigate = useNavigate();
  const searchId = useId();

  const handleSubmit = (event) => {
    event.preventDefault();
    const query = new FormData(event.currentTarget).get('q').trim();
    navigate(`/admin/inventario${query ? `?${new URLSearchParams({ q: query })}` : ''}`);
  };

  return (
    <form role="search" onSubmit={handleSubmit} className="order-last mb-3 ml-6 flex h-11 basis-full items-center gap-3 rounded-[7px] bg-paper pr-4 pl-3.5 text-ink lg:order-none lg:mb-0 lg:ml-auto lg:w-[340px] lg:basis-auto">
      <Icon name="search" className="size-[18px] text-muted" />
      <label htmlFor={searchId} className="sr-only">
        Buscar en tu tienda
      </label>
      <input id={searchId} name="q" type="search" placeholder="Buscar en tu tienda…" className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted" />
    </form>
  );
}

/** Estructura del panel de los wireframes SUPER ADMIN: barra superior negra, menú lateral y lienzo gris. */
export function AdminLayout() {
  const { user, signOut } = useAuth();
  const { pathname } = useLocation();
  const sections = sectionsForRole(user.rol);

  return (
    <div data-admin-panel className="min-h-(--viewport-height) bg-canvas text-strong">
      <header className="sticky top-0 z-30 flex flex-wrap items-center bg-ink pr-6 text-paper lg:h-[88px] lg:flex-nowrap lg:pr-[34px]">
        <div className="w-(--admin-sidebar-width) shrink-0 self-start py-4 pl-6 lg:pt-[33px] lg:pb-0">
          <p className="font-display text-[1.25rem] leading-none">VINTAGITOZZZ</p>
          <p className="mt-[9px] text-[0.62rem] font-semibold uppercase">Panel administrativo</p>
        </div>
        <p className="ml-8 hidden text-[0.95rem] md:block">
          Administración <span aria-hidden="true">/</span> {currentSectionLabel(pathname)}
        </p>
        <StoreSearch />
        <div className="ml-auto flex items-center gap-7 lg:ml-7">
          <div className="hidden h-10 w-px bg-paper md:block" />
          <ProfileMenu />
        </div>
      </header>
      <div className="flex flex-col lg:flex-row">
        <aside className="bg-ink lg:w-(--admin-sidebar-width) lg:shrink-0">
          <Sidebar sections={sections} onSignOut={signOut} />
        </aside>
        <main id="contenido" className="min-w-0 flex-1 px-4 py-8 md:px-10 lg:px-0 [&>*]:animate-fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
