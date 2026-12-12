import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, MemoryRouter, Outlet, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SiteProvider } from '@/context/SiteContext';
import { useScrollToHash } from '@/hooks/useScrollToHash';
import { env } from '@/lib/env';
import { db } from '@/mocks/db';
import { Footer } from './Footer';

const renderFooter = () =>
  render(
    <MemoryRouter>
      <SiteProvider>
        <Footer />
      </SiteProvider>
    </MemoryRouter>,
  );

function Layout() {
  useScrollToHash();
  return (
    <SiteProvider>
      <main>
        <Outlet />
      </main>
      <Footer />
    </SiteProvider>
  );
}

const renderSite = (url) => {
  const router = createMemoryRouter(
    [
      {
        element: <Layout />,
        children: [
          {
            index: true,
            element: (
              <>
                <section id="colecciones">Nuestras Colecciones</section>
                <section id="redes">Nuestras Redes</section>
              </>
            ),
          },
          { path: 'catalogo', element: <p>Catálogo</p> },
          { path: 'nosotros', element: <p>¿Quiénes Somos?</p> },
        ],
      },
    ],
    { initialEntries: [url] },
  );
  render(<RouterProvider router={router} />);
  return router;
};

const footerLink = (name) => screen.getByRole('link', { name });

describe('Footer', () => {
  it('«Colecciones» lleva a la sección de colecciones del inicio (cambio 7)', () => {
    renderFooter();
    const navigation = screen.getByRole('navigation', { name: 'Navegación' });
    expect(within(navigation).getByRole('link', { name: 'Colecciones' })).toHaveAttribute('href', '/#colecciones');
  });

  // Correcciones 12/12/2026: «Escríbenos» abre el chat de WhatsApp del negocio que entrega GET /api/sitio.
  it('«Escríbenos» de Nosotros abre el WhatsApp del negocio en otra pestaña', async () => {
    renderFooter();
    const about = screen.getByRole('navigation', { name: 'Nosotros' });
    const write = await within(about).findByRole('link', { name: 'Escríbenos' });
    expect(write).toHaveAttribute('href', `https://wa.me/${env.mockWhatsappPhone}`);
    expect(write).toHaveAttribute('target', '_blank');
    expect(within(about).queryByText('Contáctanos')).not.toBeInTheDocument();
  });

  it('cada enlace se subraya bajo el cursor y también mientras el dedo lo toca', () => {
    renderFooter();
    const navigation = screen.getByRole('navigation', { name: 'Navegación' });
    for (const link of within(navigation).getAllByRole('link')) expect(link).toHaveClass('hover:underline', 'active:underline');
  });

  it('muestra cada perfil social con el logo de la red del equipo UI (RF-28)', async () => {
    renderFooter();
    for (const profile of db.site.perfiles) {
      const link = await screen.findByRole('link', { name: `@${profile.usuario}` });
      expect(link).toHaveAttribute('href', profile.url);
      expect(link.querySelector('img')).toHaveAttribute('src', `/assets/social/${profile.plataforma}.webp`);
    }
  });
});

// jsdom no aplica los media queries: el pie móvil se mide en el lienzo de 892 px con Playwright (tabla del PR).
describe('Footer móvil (01 · Home — MÓVIL)', () => {
  // Correcciones 12/12/2026: el mismo texto en móvil y escritorio; ya no dice «Contacto» bajo lg.
  it('el último enlace de Navegación dice «Redes Sociales» en todas las pantallas', () => {
    renderFooter();
    const navigation = screen.getByRole('navigation', { name: 'Navegación' });
    expect(within(navigation).getAllByRole('link').at(-1)).toHaveTextContent(/^Redes Sociales$/);
  });

  it('el pie se dibuja en el lienzo de 892 px del wireframe móvil', () => {
    renderFooter();
    expect(screen.getByRole('contentinfo')).toHaveClass('mobile-canvas');
  });

  // El fondo oscuro de la ficha móvil termina donde empieza el pie (Ventana MÓVIL, 30/11/2026).
  it('el pie es el ancla del borde inferior del fondo de las ventanas', () => {
    renderFooter();
    expect(screen.getByRole('contentinfo')).toHaveClass('[anchor-name:--site-footer]');
  });

  it('cada título lleva la raya blanca del wireframe solo bajo lg', () => {
    renderFooter();
    for (const name of ['Navegación', 'Nosotros', 'Síguenos']) {
      expect(screen.getByRole('heading', { name })).toHaveClass('max-lg:border-b-2', 'max-lg:border-paper');
    }
  });

  it('la mascota también se dibuja bajo lg, a 217 × 200 en vez de 238 × 219', () => {
    const { container } = renderFooter();
    const mascot = container.querySelector('img[src="/assets/mascot/logo2.webp"]').parentElement;
    expect(mascot).not.toHaveClass('hidden');
    expect(mascot).toHaveClass('max-lg:scale-[0.9118]', 'max-lg:origin-top-left');
  });
});

describe('Footer: desplazamiento animado al destino (cambio 37)', () => {
  let scrolledInto;
  beforeEach(() => {
    scrolledInto = [];
    window.scrollTo = vi.fn();
    Element.prototype.scrollIntoView = vi.fn(function scrollIntoView(options) {
      scrolledInto.push([this.id, options?.behavior]);
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    delete window.scrollTo;
    delete window.matchMedia;
    delete Element.prototype.scrollIntoView;
  });

  it.each([
    ['Inicio', '/catalogo', '/'],
    ['Catálogo', '/nosotros', '/catalogo'],
    ['Acerca de vintagitozzz', '/', '/nosotros'],
    ['Acerca de vintagitozzz', '/catalogo', '/nosotros'],
  ])('«%s» desde %s sube con animación al inicio de %s, no se queda a la altura del pie', async (name, from, to) => {
    const router = renderSite(from);
    await userEvent.click(footerLink(name));
    expect(router.state.location.pathname).toBe(to);
    expect(window.scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0, behavior: 'smooth' });
  });

  it('en la misma página, «Catálogo» también sube con animación al inicio', async () => {
    renderSite('/catalogo');
    await userEvent.click(footerLink('Catálogo'));
    expect(window.scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0, behavior: 'smooth' });
  });

  it.each([
    ['Colecciones', '/catalogo', 'colecciones'],
    ['Colecciones', '/', 'colecciones'],
    ['Redes Sociales', '/catalogo', 'redes'],
    ['Redes Sociales', '/', 'redes'],
  ])('«%s» desde %s baja con animación a #%s', async (name, from, sectionId) => {
    renderSite(from);
    await userEvent.click(footerLink(name));
    await vi.waitFor(() => expect(scrolledInto).toEqual([[sectionId, 'smooth']]));
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it('con prefers-reduced-motion el salto es instantáneo', async () => {
    window.matchMedia = (query) => ({ matches: query === '(prefers-reduced-motion: reduce)' });
    renderSite('/catalogo');
    await userEvent.click(footerLink('Inicio'));
    expect(window.scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0, behavior: 'auto' });
    await userEvent.click(footerLink('Redes Sociales'));
    await vi.waitFor(() => expect(scrolledInto).toEqual([['redes', 'auto']]));
  });

  it('Atrás y Adelante no repiten la animación del enlace', async () => {
    const router = renderSite('/catalogo');
    await userEvent.click(footerLink('Inicio'));
    await act(() => router.navigate(-1));
    expect(screen.getByText('Catálogo', { selector: 'p' })).toBeInTheDocument();
    await act(() => router.navigate(1));
    expect(screen.getByText('Nuestras Colecciones')).toBeInTheDocument();
    expect(window.scrollTo).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['Inicio', '/catalogo', () => screen.getByRole('main')],
    ['Acerca de vintagitozzz', '/', () => screen.getByRole('main')],
    ['Colecciones', '/catalogo', () => document.getElementById('colecciones')],
    ['Redes Sociales', '/catalogo', () => document.getElementById('redes')],
  ])('«%s» desde %s deja el foco en el destino, sin desplazar: el siguiente Tab no vuelve al pie', async (name, from, destination) => {
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    renderSite(from);
    await userEvent.click(footerLink(name));
    await vi.waitFor(() => expect(destination()).toHaveFocus());
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: true });
  });
});
