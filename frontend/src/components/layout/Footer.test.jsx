import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, MemoryRouter, Outlet, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SiteProvider } from '@/context/SiteContext';
import { useScrollToHash } from '@/hooks/useScrollToHash';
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
          { index: true, element: <section id="colecciones">Nuestras Colecciones</section> },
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

  it('muestra cada perfil social con el logo de la red del equipo UI (RF-28)', async () => {
    renderFooter();
    for (const profile of db.site.perfiles) {
      const link = await screen.findByRole('link', { name: `@${profile.usuario}` });
      expect(link).toHaveAttribute('href', profile.url);
      expect(link.querySelector('img')).toHaveAttribute('src', `/assets/social/${profile.plataforma}.webp`);
    }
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
    ['Redes sociales', '/catalogo', 'contacto'],
    ['Contáctanos', '/nosotros', 'contacto'],
  ])('«%s» desde %s baja con animación a #%s', async (name, from, sectionId) => {
    renderSite(from);
    await userEvent.click(footerLink(name));
    await vi.waitFor(() => expect(scrolledInto).toEqual([[sectionId, 'smooth']]));
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  it('«Redes sociales» conserva el filtro de la página actual', () => {
    renderSite('/catalogo?tipo=chaquetas');
    expect(footerLink('Redes sociales')).toHaveAttribute('href', '/catalogo?tipo=chaquetas#contacto');
    expect(footerLink('Contáctanos')).toHaveAttribute('href', '/catalogo?tipo=chaquetas#contacto');
  });

  it('con prefers-reduced-motion el salto es instantáneo', async () => {
    window.matchMedia = (query) => ({ matches: query === '(prefers-reduced-motion: reduce)' });
    renderSite('/catalogo');
    await userEvent.click(footerLink('Inicio'));
    expect(window.scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0, behavior: 'auto' });
    await userEvent.click(footerLink('Redes sociales'));
    await vi.waitFor(() => expect(scrolledInto).toEqual([['contacto', 'auto']]));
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
  ])('«%s» desde %s deja el foco en el destino, sin desplazar: el siguiente Tab no vuelve al pie', async (name, from, destination) => {
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    renderSite(from);
    await userEvent.click(footerLink(name));
    await vi.waitFor(() => expect(destination()).toHaveFocus());
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: true });
  });

  it('«Redes sociales» deja el foco en el enlace: ya está dentro del destino', async () => {
    renderSite('/catalogo');
    await userEvent.click(footerLink('Redes sociales'));
    await vi.waitFor(() => expect(scrolledInto).toEqual([['contacto', 'smooth']]));
    expect(footerLink('Redes sociales')).toHaveFocus();
  });
});
