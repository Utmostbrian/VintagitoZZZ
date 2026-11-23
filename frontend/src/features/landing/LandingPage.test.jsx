import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { saveAnalyticsConsent } from '@/lib/analytics';
import { db } from '@/mocks/db';
import { server } from '@/mocks/server';
import { FEATURED_AUTOPLAY_MS } from './FeaturedGrid';
import LandingPage from './LandingPage';
import { renderPublicPage } from './testUtils';

const featuredProducts = () =>
  db.products.filter((product) => product.destacado).sort((a, b) => a.destacado.orden - b.destacado.orden);

describe('LandingPage (P-01)', () => {
  it('lleva a cada tipo de la portada al catálogo filtrado y a cada estilo en un toque (RF-12)', async () => {
    renderPublicPage(<LandingPage />);
    const categories = await screen.findByRole('region', { name: 'Nuestras Categorías' });
    for (const card of db.site.categorias_portada) {
      const type = db.types.find((item) => item.slug === card.tipo);
      expect(await within(categories).findByRole('link', { name: new RegExp(type.nombre) })).toHaveAttribute(
        'href',
        `/catalogo?tipo=${type.slug}`,
      );
    }
    expect(within(categories).getByRole('link', { name: 'Ver Catálogo' })).toHaveAttribute('href', '/catalogo');

    const collections = screen.getByRole('region', { name: 'Nuestras Colecciones' });
    const visibleCards = db.site.colecciones_portada.filter((card) => card.visible);
    expect(within(collections).getAllByRole('link')).toHaveLength(visibleCards.length);
    for (const card of visibleCards) {
      const style = db.styles.find((item) => item.slug === card.estilo);
      expect(within(collections).getByRole('link', { name: style.nombre })).toHaveAttribute('href', `/colecciones/${style.slug}`);
    }
  });

  it('muestra las marcas del sitio en la franja de la portada', async () => {
    renderPublicPage(<LandingPage />);
    const brands = await screen.findByRole('list', { name: 'Marcas' });
    const names = within(brands).getAllByRole('img').map((image) => image.getAttribute('alt'));
    expect(names).toEqual(db.site.marcas.map((brand) => brand.nombre));
  });

  it('pausa y reanuda la franja de marcas con un botón (WCAG 2.2.2)', async () => {
    const user = userEvent.setup();
    const { container } = renderPublicPage(<LandingPage />);
    await screen.findByRole('list', { name: 'Marcas' });
    const brandLists = () => [...container.querySelectorAll('ul.animate-marquee')];

    await user.click(screen.getByRole('button', { name: 'Pausar marcas' }));
    for (const list of brandLists()) expect(list).toHaveStyle({ animationPlayState: 'paused' });

    await user.click(screen.getByRole('button', { name: 'Reanudar marcas' }));
    for (const list of brandLists()) expect(list).not.toHaveStyle({ animationPlayState: 'paused' });
  });

  it('abre la prenda central en un toque y trae al centro la que se toca a un lado (RF-06, RF-12)', async () => {
    const user = userEvent.setup();
    const featured = featuredProducts();
    renderPublicPage(<LandingPage />);
    const carousel = await screen.findByRole('region', { name: /Favoritos/ });
    const firstLink = await within(carousel).findByRole('link', { name: featured[0].titulo });
    expect(firstLink).toHaveAttribute('href', `/?prenda=${featured[0]._id}`);
    expect(firstLink).toHaveAttribute('aria-current', 'true');

    await user.click(within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` }));
    expect(within(carousel).getByRole('link', { name: featured[1].titulo })).toHaveAttribute('aria-current', 'true');
  });

  it('deja el foco en la prenda que llega al centro al activarla con el teclado (WCAG 2.4.3)', async () => {
    const user = userEvent.setup();
    const featured = featuredProducts();
    renderPublicPage(<LandingPage />);
    const carousel = await screen.findByRole('region', { name: /Favoritos/ });
    await within(carousel).findByRole('link', { name: featured[0].titulo });

    within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` }).focus();
    await user.keyboard('{Enter}');
    expect(within(carousel).getByRole('link', { name: featured[1].titulo })).toHaveFocus();
  });

  it('saca del recorrido de teclado bajo lg las tarjetas extremas que quedan fuera de la pantalla (WCAG 2.4.11)', async () => {
    const featured = featuredProducts();
    renderPublicPage(<LandingPage />);
    const carousel = await screen.findByRole('region', { name: /Favoritos/ });
    await within(carousel).findByRole('link', { name: featured[0].titulo });

    // jsdom no evalúa Tailwind: la medición en navegador de 768 a 1024 px es la evidencia de Playwright del PR.
    const outerCards = [featured[2], featured.at(-2)].map((product) =>
      within(carousel).getByRole('button', { name: `Ver ${product.titulo}` }),
    );
    for (const card of outerCards) expect(card).toHaveClass('max-lg:hidden');
    expect(within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` })).not.toHaveClass('max-lg:hidden');
  });

  describe('carrusel de favoritos en loop', () => {
    // Solo el intervalo del carrusel es falso: React, MSW y waitFor siguen con el reloj real y los efectos se aplican antes de avanzar.
    beforeEach(() => vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] }));
    afterEach(() => vi.useRealTimers());

    it('avanza solo y vuelve a la primera prenda después de la última', async () => {
      const featured = featuredProducts();
      renderPublicPage(<LandingPage />);
      const carousel = await screen.findByRole('region', { name: /Favoritos/ });
      await within(carousel).findByRole('link', { name: featured[0].titulo });

      act(() => vi.advanceTimersByTime(FEATURED_AUTOPLAY_MS));
      expect(within(carousel).getByRole('link', { name: featured[1].titulo })).toHaveAttribute('aria-current', 'true');

      act(() => vi.advanceTimersByTime(FEATURED_AUTOPLAY_MS * (featured.length - 1)));
      expect(within(carousel).getByRole('link', { name: featured[0].titulo })).toHaveAttribute('aria-current', 'true');
    });

    it('se detiene con el botón de pausa y sigue al reanudar (WCAG 2.2.2)', async () => {
      const user = userEvent.setup();
      const featured = featuredProducts();
      renderPublicPage(<LandingPage />);
      const carousel = await screen.findByRole('region', { name: /Favoritos/ });
      await within(carousel).findByRole('link', { name: featured[0].titulo });

      await user.click(within(carousel).getByRole('button', { name: 'Pausar carrusel' }));
      await user.unhover(carousel);
      act(() => vi.advanceTimersByTime(FEATURED_AUTOPLAY_MS * 2));
      expect(within(carousel).getByRole('link', { name: featured[0].titulo })).toHaveAttribute('aria-current', 'true');

      await user.click(within(carousel).getByRole('button', { name: 'Reanudar carrusel' }));
      await user.unhover(carousel);
      act(() => vi.advanceTimersByTime(FEATURED_AUTOPLAY_MS));
      expect(within(carousel).getByRole('link', { name: featured[1].titulo })).toHaveAttribute('aria-current', 'true');
    });
  });

  it('registra view_item_list de destacados cuando la analítica está aceptada (RF-25)', async () => {
    saveAnalyticsConsent(true);
    renderPublicPage(<LandingPage />);
    await waitFor(() => expect(db.events.map((event) => event.tipo)).toContain('view_item_list'));
    expect(db.events.find((event) => event.tipo === 'view_item_list')).toMatchObject({ lista: 'destacados' });
  });

  it('enlaza los perfiles y lleva cada publicación a su prenda vinculada (RF-13, RF-14)', async () => {
    renderPublicPage(<LandingPage />);
    const social = await screen.findByRole('region', { name: /Nuestras Redes/ });
    expect(social).toHaveAttribute('id', 'redes');
    for (const profile of db.site.perfiles) {
      expect(within(social).getAllByRole('link', { name: new RegExp(`@${profile.usuario}`) })[0]).toHaveAttribute(
        'href',
        profile.url,
      );
    }
    const [post] = db.site.publicaciones;
    const linked = db.products.find((product) => product.slug === post.productos[0]);
    await waitFor(() =>
      expect(within(social).getAllByRole('link').map((link) => link.getAttribute('href'))).toContain(`/?prenda=${linked._id}`),
    );
  });

  it('ofrece reintentar cuando los destacados no cargan', async () => {
    server.use(http.get('*/api/productos/destacados', () => HttpResponse.json({}, { status: 503 })));
    const user = userEvent.setup();
    renderPublicPage(<LandingPage />);
    const retry = await screen.findByRole('button', { name: 'Reintentar' });
    server.resetHandlers();
    await user.click(retry);
    const carousel = await screen.findByRole('region', { name: /Favoritos/ });
    expect(await within(carousel).findByRole('link', { name: featuredProducts()[0].titulo })).toBeInTheDocument();
  });
});
