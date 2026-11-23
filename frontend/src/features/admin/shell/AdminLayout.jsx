import { useId, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { Icon } from '@/components/ui/Icon';
import { useAuth } from '@/context/AuthContext';
import { ProfileMenu } from './ProfileMenu';
import { ADMIN_SECTIONS, sectionsForRole } from './sections';

function currentSectionLabel(pathname) {
  const segment = pathname.replace(/^\/admin\/?/, '').split('/')[0];
  return ADMIN_SECTIONS.find((section) => section.path === segment)?.label ?? 'Inicio';
}

function Sidebar({ sections, onNavigate, onSignOut }) {
  return (
    <nav aria-label="Panel" className="flex h-full flex-col justify-between bg-ink pt-12 pb-10 text-paper">
      <ul className="space-y-2">
        {sections.map((section) => (
          <li key={section.path}>
            <NavLink
              to={`/admin/${section.path}`}
              end={section.path === ''}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 px-6 py-3 font-heading text-[0.95rem] ${isActive ? 'bg-paper text-ink' : 'hover:bg-strong'}`
              }
            >
              <Icon name={section.icon} className="size-5" />
              {section.label}
            </NavLink>
          </li>
        ))}
      </ul>
      <button type="button" onClick={onSignOut} className="mx-auto min-h-11 font-heading text-sm uppercase hover:underline">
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
    <form role="search" onSubmit={handleSubmit} className="hidden h-11 w-[340px] items-center gap-3 rounded-md bg-paper px-4 text-ink lg:flex">
      <Icon name="search" className="size-5 text-muted" />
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
  const [menuOpen, setMenuOpen] = useState(false);
  const sections = sectionsForRole(user.rol);

  return (
    <div className="min-h-dvh bg-canvas text-strong">
      <header className="sticky top-0 z-30 flex h-[88px] items-center gap-4 bg-ink px-4 text-paper md:px-6">
        <button
          type="button"
          aria-label="Abrir menú"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
          className="flex size-11 items-center justify-center lg:hidden"
        >
          <Icon name="layout" />
        </button>
        <div className="w-[190px] shrink-0">
          <p className="font-display text-2xl leading-none">VINTAGITOZZZ</p>
          <p className="mt-1 text-[0.6rem] font-semibold uppercase">Panel administrativo</p>
        </div>
        <p className="hidden text-sm md:block">
          Administración <span aria-hidden="true">/</span> {currentSectionLabel(pathname)}
        </p>
        <div className="ml-auto flex items-center gap-5">
          <StoreSearch />
          <div className="hidden h-10 border-l border-paper/60 md:block" />
          <ProfileMenu />
        </div>
      </header>
      <div className="flex">
        <aside className={`${menuOpen ? 'fixed inset-y-[88px] left-0 z-30 w-64' : 'hidden'} lg:sticky lg:top-[88px] lg:block lg:h-[calc(100dvh-88px)] lg:w-[224px] lg:shrink-0`}>
          <Sidebar sections={sections} onNavigate={() => setMenuOpen(false)} onSignOut={signOut} />
        </aside>
        <main id="contenido" className="min-w-0 flex-1 px-4 py-8 md:px-10 lg:px-14">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
