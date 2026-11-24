import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '@/mocks/db';
import { server } from '@/mocks/server';
import { imageUrl } from '@/utils/cloudinary';
import { BrandStrip } from './BrandStrip';
import { CARD_DIP_SCALE, FEATURED_AUTOPLAY_MS, FEATURED_EASING, FEATURED_TRANSITION_MS } from './FeaturedGrid';
import LandingPage from './LandingPage';
import { renderCatalogRoute } from '@/features/catalog/testing';

const featuredProducts = () =>
  db.products.filter((product) => product.destacado).sort((a, b) => a.destacado.orden - b.destacado.orden);

describe('LandingPage (P-01)', () => {
  it('lleva a cada tipo de la portada al catálogo filtrado y a cada estilo en un toque (RF-12)', async () => {
    renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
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

  // Desde lg el lienzo mide el ancho real / 0,67 (1528 px o más): las coordenadas del wireframe se toman sobre un
  // lienzo de 1440 px centrado para que nada se estire; la foto y la franja de la portada siguen a todo el ancho.
  it('dibuja cada bloque de la portada sobre el lienzo de 1440 px del wireframe, centrado', async () => {
    renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
    const sections = await Promise.all(
      ['Nuestras Categorías', /Favoritos/, 'Nuestras Colecciones', /Nuestras Redes/].map((name) => screen.findByRole('region', { name })),
    );
    const heroTitle = screen.getByRole('heading', { level: 1, name: 'VINTAGITOZZZ' });

    for (const box of [...sections, heroTitle.parentElement]) expect(box).toHaveClass('lg:mx-auto', 'lg:max-w-canvas');
    expect(screen.getByRole('region', { name: 'Portada' })).not.toHaveClass('lg:max-w-canvas');
  });

  it('muestra las marcas del sitio en la franja de la portada', async () => {
    renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
    const brands = await screen.findByRole('list', { name: 'Marcas' });
    const names = within(brands).getAllByRole('img').map((image) => image.getAttribute('alt'));
    expect(names).toEqual(db.site.marcas.map((brand) => brand.nombre));
  });

  it('dibuja cada logo a la mitad de su recurso, que trae la caja y el giro del SVG al doble', async () => {
    renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
    const brands = await screen.findByRole('list', { name: 'Marcas' });
    const images = within(brands).getAllByRole('img');
    // Con src el navegador lo tomaría como candidato 1x y dibujaría el logo al doble.
    expect(images.map((image) => image.getAttribute('src'))).toEqual(images.map(() => null));
    expect(images.map((image) => image.getAttribute('srcset'))).toEqual(db.site.marcas.map((brand) => `${brand.imagen} 2x`));
  });

  it('resuelve en Cloudinary el logo que Mi página guarda como public_id', () => {
    render(<BrandStrip brands={[{ nombre: 'Levis', imagen: 'site/marca-levis' }]} />);
    const logo = within(screen.getByRole('list', { name: 'Marcas' })).getByRole('img', { name: 'Levis' });
    expect(logo).toHaveAttribute('srcset', `${imageUrl('site/marca-levis')} 2x`);
    expect(logo.getAttribute('srcset')).toMatch(/^https:\/\/res\.cloudinary\.com\//);
  });

  it('la franja de marcas no dibuja controles: se detiene bajo el puntero y queda quieta con movimiento reducido', async () => {
    const { container } = renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
    const brands = await screen.findByRole('list', { name: 'Marcas' });
    const strip = brands.parentElement;
    expect(within(strip).queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Pausar|Reanudar/ })).not.toBeInTheDocument();
    expect(strip).toHaveClass('hover:*:[animation-play-state:paused]');
    for (const list of container.querySelectorAll('ul.animate-marquee')) expect(list).toHaveClass('motion-reduce:animate-none');
  });

  it('abre la prenda central en un toque y trae al centro la que se toca a un lado (RF-06, RF-12)', async () => {
    const user = userEvent.setup();
    const featured = featuredProducts();
    renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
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
    renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
    const carousel = await screen.findByRole('region', { name: /Favoritos/ });
    await within(carousel).findByRole('link', { name: featured[0].titulo });

    within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` }).focus();
    await user.keyboard('{Enter}');
    expect(within(carousel).getByRole('link', { name: featured[1].titulo })).toHaveFocus();
  });

  it('saca del recorrido de teclado bajo lg las tarjetas extremas que quedan fuera de la pantalla (WCAG 2.4.11)', async () => {
    const featured = featuredProducts();
    renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
    const carousel = await screen.findByRole('region', { name: /Favoritos/ });
    await within(carousel).findByRole('link', { name: featured[0].titulo });

    // jsdom no evalúa Tailwind: la medición en navegador de 768 a 1024 px es la evidencia de Playwright del PR.
    const outerCards = [featured[2], featured.at(-2)].map((product) =>
      within(carousel).getByRole('button', { name: `Ver ${product.titulo}` }),
    );
    for (const card of outerCards) expect(card.parentElement).toHaveClass('max-lg:hidden');
    expect(within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` }).parentElement).not.toHaveClass('max-lg:hidden');
  });

  describe('carrusel de favoritos en loop', () => {
    // Solo el intervalo del carrusel es falso: React, MSW y waitFor siguen con el reloj real y los efectos se aplican antes de avanzar.
    beforeEach(() => vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] }));
    afterEach(() => vi.useRealTimers());

    it('avanza solo y vuelve a la primera prenda después de la última', async () => {
      const featured = featuredProducts();
      renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
      const carousel = await screen.findByRole('region', { name: /Favoritos/ });
      await within(carousel).findByRole('link', { name: featured[0].titulo });

      act(() => vi.advanceTimersByTime(FEATURED_AUTOPLAY_MS));
      expect(within(carousel).getByRole('link', { name: featured[1].titulo })).toHaveAttribute('aria-current', 'true');

      act(() => vi.advanceTimersByTime(FEATURED_AUTOPLAY_MS * (featured.length - 1)));
      expect(within(carousel).getByRole('link', { name: featured[0].titulo })).toHaveAttribute('aria-current', 'true');
    });

    it('no dibuja botón de pausa: se detiene con el puntero o el foco dentro y sigue al salir (WCAG 2.2.2)', async () => {
      const user = userEvent.setup();
      const featured = featuredProducts();
      renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
      const carousel = await screen.findByRole('region', { name: /Favoritos/ });
      const centerLink = await within(carousel).findByRole('link', { name: featured[0].titulo });
      expect(within(carousel).queryByRole('button', { name: /Pausar|Reanudar/ })).not.toBeInTheDocument();

      await user.hover(centerLink);
      act(() => vi.advanceTimersByTime(FEATURED_AUTOPLAY_MS * 2));
      expect(within(carousel).getByRole('link', { name: featured[0].titulo })).toHaveAttribute('aria-current', 'true');

      await user.unhover(centerLink);
      act(() => centerLink.focus());
      act(() => vi.advanceTimersByTime(FEATURED_AUTOPLAY_MS * 2));
      expect(within(carousel).getByRole('link', { name: featured[0].titulo })).toHaveAttribute('aria-current', 'true');

      act(() => centerLink.blur());
      act(() => vi.advanceTimersByTime(FEATURED_AUTOPLAY_MS));
      expect(within(carousel).getByRole('link', { name: featured[1].titulo })).toHaveAttribute('aria-current', 'true');
    });
  });

  describe('transición de cartas del carrusel', () => {
    // jsdom no calcula cajas: cada carta mide la caja de su posición en el SVG Home (x, y, ancho, alto).
    const WIREFRAME_BOXES = {
      'lg:-left-[calc(123/1440*100%)]': [-123, -94, 360, 547.5],
      'lg:wf-x-282': [282, -28, 266, 404],
      'lg:wf-x-593': [593, 0, 266, 342],
      'lg:wf-x-896': [896, -38, 266, 404],
      'lg:wf-x-1207': [1207, -99, 360, 547.5],
    };
    const wireframeBox = (element) =>
      Object.entries(WIREFRAME_BOXES).find(([slotClass]) => element.classList.contains(slotClass))?.[1] ?? [0, 0, 0, 0];

    beforeEach(() => {
      vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function measure() {
        const [left, top, width, height] = wireframeBox(this);
        return { left, top, width, height };
      });
    });

    afterEach(() => {
      vi.restoreAllMocks();
      vi.useRealTimers();
      delete Element.prototype.animate;
      delete window.matchMedia;
    });

    const renderCarousel = async () => {
      const featured = featuredProducts();
      renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
      const carousel = await screen.findByRole('region', { name: /Favoritos/ });
      await within(carousel).findByRole('link', { name: featured[0].titulo });
      return { carousel, featured };
    };

    const transformAt = (keyframes, offset) => keyframes.find((frame) => frame.offset === offset)?.transform ?? '';
    const tiltOf = (transform) => Number(transform.match(/rotate\((-?[\d.]+)deg\)/)?.[1] ?? 0);
    const scaleOf = (transform) => transform.match(/scale\(([\d.]+), ([\d.]+)\)/)?.slice(1).map(Number) ?? [1, 1];

    it('gira y achica cada carta a mitad del cambio con la curva y la duración de la carta, y en reposo no deja transformación', async () => {
      const user = userEvent.setup();
      const animate = vi.fn();
      Element.prototype.animate = animate;
      const { carousel, featured } = await renderCarousel();
      const incomingCard = within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` }).parentElement;

      await user.click(within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` }));

      expect(within(carousel).getByRole('link', { name: featured[1].titulo }).parentElement).toBe(incomingCard);
      const incomingMove = animate.mock.calls[animate.mock.contexts.indexOf(incomingCard)];
      expect(incomingMove[0][0].transform).toMatch(/^translate\(303px, -7px\) /);
      const moves = animate.mock.calls
        .map(([keyframes], index) => ({ keyframes, card: animate.mock.contexts[index] }))
        .filter(({ keyframes }) => keyframes.some((frame) => 'transform' in frame));
      expect(moves.length).toBeGreaterThanOrEqual(3);
      for (const [keyframes, options] of animate.mock.calls) {
        expect(options).toEqual({ duration: FEATURED_TRANSITION_MS, easing: FEATURED_EASING });
        const animated = new Set(keyframes.flatMap((frame) => Object.keys(frame)).filter((key) => key !== 'offset'));
        expect([...animated].every((key) => key === 'transform' || key === 'opacity')).toBe(true);
        expect(keyframes.at(-1)).toEqual(animated.has('transform') ? { transform: 'none' } : { opacity: 1 });
      }
      for (const { keyframes, card } of moves) {
        const [fromX, fromY] = scaleOf(keyframes[0].transform);
        const [halfwayX, halfwayY] = scaleOf(transformAt(keyframes, 0.5));
        expect(halfwayX).toBeCloseTo(((fromX + 1) / 2) * CARD_DIP_SCALE);
        expect(halfwayY).toBeCloseTo(((fromY + 1) / 2) * CARD_DIP_SCALE);
        const tilt = Math.abs(tiltOf(transformAt(keyframes, 0.5)));
        const [minTilt, maxTilt] = card.querySelector('[aria-current]') ? [0, 0] : [4, 6];
        expect(tilt).toBeGreaterThanOrEqual(minTilt);
        expect(tilt).toBeLessThanOrEqual(maxTilt);
      }
      for (const control of within(carousel).getAllByRole('link').concat(within(carousel).getAllByRole('button'))) {
        expect(control.parentElement.style.transform).toBe('');
      }
    });

    it('las cartas que saltan más de un lugar aparecen con opacidad en vez de cruzar el carrusel', async () => {
      const user = userEvent.setup();
      const animate = vi.fn();
      Element.prototype.animate = animate;
      const { carousel, featured } = await renderCarousel();
      const jumpingCards = [
        within(carousel).getByRole('link', { name: featured[0].titulo }),
        within(carousel).getByRole('button', { name: `Ver ${featured[2].titulo}` }),
      ].map((control) => control.parentElement);

      await user.click(within(carousel).getByRole('button', { name: `Ver ${featured[2].titulo}` }));

      for (const card of jumpingCards) {
        expect(animate.mock.calls[animate.mock.contexts.indexOf(card)][0]).toEqual([{ opacity: 0 }, { opacity: 1 }]);
      }
    });

    it('con movimiento reducido no rota sola ni anima el cambio de carta', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      const user = userEvent.setup();
      const animate = vi.fn();
      Element.prototype.animate = animate;
      window.matchMedia = (query) => ({ matches: query === '(prefers-reduced-motion: reduce)' });
      const { carousel, featured } = await renderCarousel();

      act(() => vi.advanceTimersByTime(FEATURED_AUTOPLAY_MS * 2 + 1));
      expect(within(carousel).getByRole('link', { name: featured[0].titulo })).toHaveAttribute('aria-current', 'true');

      await user.click(within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` }));

      expect(within(carousel).getByRole('link', { name: featured[1].titulo })).toHaveAttribute('aria-current', 'true');
      expect(animate).not.toHaveBeenCalled();
    });
  });

  it('registra view_item_list de destacados sin pedir consentimiento (RF-25)', async () => {
    renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
    await waitFor(() => expect(db.events.map((event) => event.tipo)).toContain('view_item_list'));
    expect(db.events.find((event) => event.tipo === 'view_item_list')).toMatchObject({ lista: 'destacados' });
  });

  it('enlaza los perfiles y lleva cada publicación a su prenda vinculada (RF-13, RF-14)', async () => {
    renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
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

  it('muestra una línea de texto mientras carga la portada, sin bloques de esqueleto (cambio 7)', () => {
    const { container } = renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
    expect(screen.getByRole('status')).toHaveTextContent('Cargando…');
    expect(container.querySelector('.animate-pulse')).toBeNull();
  });

  it('avisa con una sola línea de texto, sin botón de reintentar, cuando los favoritos no cargan (cambio 7)', async () => {
    server.use(http.get('*/api/productos/destacados', () => HttpResponse.json({}, { status: 503 })));
    renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
    const alert = await screen.findByRole('alert');
    expect(alert.tagName).toBe('P');
    expect(alert).toHaveTextContent('No pudimos cargar los favoritos.');
    expect(screen.queryByRole('button', { name: 'Reintentar' })).toBeNull();
  });

  it('pone los gatos del wireframe Home: acostado sobre «Nuestras Colecciones», pose5 en Instagram y pose13 en TikTok', async () => {
    const { container } = renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
    const collections = await screen.findByRole('region', { name: 'Nuestras Colecciones' });
    const social = screen.getByRole('region', { name: /Nuestras Redes/ });
    const mascotSources = (region) => [...region.querySelectorAll('img[src^="/assets/mascot/"]')].map((image) => image.getAttribute('src'));

    expect(mascotSources(collections)).toEqual(['/assets/mascot/gato-acostado.webp']);
    expect(mascotSources(social)).toEqual(['/assets/mascot/pose5.webp', '/assets/mascot/pose13.webp']);
    expect(container.querySelector('img[src="/assets/mascot/pose4.webp"], img[src="/assets/mascot/pose14.webp"]')).toBeNull();
  });

  it('lleva el id colecciones en «Nuestras Colecciones», destino del menú (cambio 7)', async () => {
    renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
    const collections = await screen.findByRole('region', { name: 'Nuestras Colecciones' });
    expect(collections).toHaveAttribute('id', 'colecciones');
  });
});
