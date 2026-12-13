import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { env } from '@/lib/env';
import { db } from '@/mocks/db';
import { server } from '@/mocks/server';
import { acceptGa4, gaEvent, resetGa4 } from '@/test/ga4';
import { expectFadesOut, stubExitAnimation } from '@/test/exitAnimation';
import { canonicalUrl, jsonLdOfType } from '@/test/head';
import { IDLE_WAIT_MS } from '@/test/idle';
import { imageSrcSet, imageUrl } from '@/utils/cloudinary';
import { BrandStrip } from './BrandStrip';
import { FEATURED_EASING, FEATURED_TRANSITION_MS } from './FeaturedGrid';
import LandingPage from './LandingPage';
import { renderCatalogRoute, scrollToGridEnd } from '@/features/catalog/testing';

const featuredProducts = () =>
  db.products.filter((product) => product.destacado).sort((a, b) => a.destacado.orden - b.destacado.orden);

// Tarjeta de la cascada que da la vuelta: se desvanece donde estaba y reaparece en su lugar nuevo, sin cruzar las demás.
const expectFadesAcross = (keyframes) => {
  const [leaving, gone, arriving, shown] = keyframes;
  expect(leaving.transform).toMatch(/^translate\(/);
  expect(leaving.opacity).toBe(1);
  expect(gone).toEqual({ transform: leaving.transform, opacity: 0, offset: 0.5 });
  expect(arriving).toEqual({ transform: 'none', opacity: 0, offset: 0.5 });
  expect(shown).toEqual({ transform: 'none', opacity: 1 });
};

// Un toque dispara el puntero táctil y después los eventos de mouse de compatibilidad, sin salida.
const tap = (element) => {
  fireEvent.pointerEnter(element, { pointerType: 'touch' });
  fireEvent.mouseEnter(element);
};

// El seed tiene cuatro colecciones en portada desde que Y2K quedó inactivo (cambio 50); el panel puede reactivarlo y
// volver a cinco, que estas pruebas reproducen.
const addFifthCollection = () => {
  db.styles.find((style) => style.slug === 'y2k').activo = true;
  db.site.colecciones_portada.push({ estilo: 'y2k', cloudinary_public_id: 'products/russell_sudadera_chompa3', orden: 5, visible: true });
};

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

  it('cada categoría crece con una transición suave solo bajo el cursor, el foco de teclado o el dedo que la toca (hot feature 26/11/2026)', async () => {
    renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
    const categories = await screen.findByRole('region', { name: 'Nuestras Categorías' });
    const type = db.types.find((item) => item.slug === db.site.categorias_portada[0].tipo);
    const card = await within(categories).findByRole('link', { name: new RegExp(type.nombre) });
    expect(card).toHaveClass('transition-transform', 'pointer-fine:hover:scale-108', 'focus-visible:scale-108', 'active:scale-108');
    expect(card).not.toHaveClass('scale-108');
  });

  it('la foto de cada colección crece bajo el cursor o el dedo, sin quedar crecida tras un toque', async () => {
    renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
    const collections = await screen.findByRole('region', { name: 'Nuestras Colecciones' });
    const [card] = await within(collections).findAllByRole('link');
    const photo = card.querySelector('img');
    expect(photo).toHaveClass('transition-transform', 'pointer-fine:group-hover:scale-105', 'group-active:scale-105');
    expect(photo).not.toHaveClass('group-hover:scale-105');
  });

  it('el degradé negro de cada categoría aparece recién con el cursor encima, como en Nuestras Colecciones (hot fix 26/11/2026)', async () => {
    renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
    const categories = await screen.findByRole('region', { name: 'Nuestras Categorías' });
    const collections = screen.getByRole('region', { name: 'Nuestras Colecciones' });
    const [card] = await within(categories).findAllByRole('link', { name: /Ver más/ });
    const scrimOf = (link) => link.querySelector('.to-scrim');
    expect(scrimOf(card)).toHaveClass('pointer-fine:opacity-0', 'pointer-fine:group-hover:opacity-100', 'group-focus-visible:opacity-100');
    expect(scrimOf(card).className).toBe(scrimOf(within(collections).getAllByRole('link')[0]).className);
  });

  // Pedido del responsable (23/11/2026): desde lg la portada ocupa todo el ancho y cada pieza lleva su centro a la
  // fracción del wireframe de 1440 px, sin un lienzo centrado.
  it('desde lg cada bloque de la portada ocupa todo el ancho y el título se centra en la x del wireframe', async () => {
    renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
    const sections = await Promise.all(
      ['Portada', 'Nuestras Categorías', /Favoritos/, 'Nuestras Colecciones', /Nuestras Redes/].map((name) => screen.findByRole('region', { name })),
    );

    for (const section of sections) expect(section).not.toHaveClass('lg:mx-auto');
    expect(screen.getByRole('heading', { level: 1, name: 'VINTAGITOZZZ' })).toHaveClass('lg:wf-cx-711');
  });

  // Decisión «Columnas fluidas» (24/11/2026): mismo número de columnas que el wireframe Home, huecos y márgenes del SVG
  // en px de maqueta y tarjetas que crecen hasta llenar el ancho.
  it('desde lg categorías, colecciones y redes son columnas fluidas con los márgenes y huecos del wireframe', async () => {
    db.site.colecciones_portada = db.site.colecciones_portada.slice(0, 4);
    renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
    const categories = await screen.findByRole('region', { name: 'Nuestras Categorías' });
    const categoryList = (await within(categories).findAllByRole('listitem'))[0].parentElement;
    expect(categoryList).toHaveClass('lg:grid-cols-4', 'lg:gap-x-[59.5px]', 'lg:ml-[99px]', 'lg:mr-[98px]', 'lg:w-auto', 'lg:self-stretch');

    const collectionItems = within(screen.getByRole('region', { name: 'Nuestras Colecciones' })).getAllByRole('listitem');
    expect(collectionItems[0].parentElement.style.getPropertyValue('--cover-rows')).toBe('5px auto 22px auto 5px');
    expect(collectionItems[0].parentElement).toHaveClass(
      'lg:grid-cols-[367fr_569fr_367fr]',
      'lg:grid-rows-(--cover-rows)',
      'lg:gap-x-[34px]',
      'lg:ml-[29.6px]',
      'lg:mr-[39.4px]',
      'lg:w-auto',
      'lg:self-stretch',
    );
    expect(collectionItems[1]).toHaveClass('lg:aspect-569/333');
    expect(collectionItems[2]).toHaveClass('lg:aspect-569/333');

    const social = await screen.findByRole('region', { name: /Nuestras Redes/ });
    const socialList = social.querySelector(':scope > ul');
    expect(social).toHaveClass('lg:@container');
    expect(socialList).toHaveClass('lg:grid', 'lg:grid-cols-2', 'lg:w-[calc(546/608*100%)]', 'lg:gap-x-[calc(54/546*100%)]');
    for (const card of socialList.children) expect(card).toHaveClass('aspect-[246/339]', '@container', '[--u:calc(100cqw/246)]');
    for (const card of socialList.children) expect(`${card.className} ${card.firstElementChild?.nextElementSibling?.className}`).not.toMatch(/(?<!max-)lg:(absolute|w-\[|h-\[)/);

    const home = document.body.innerHTML;
    expect(home).not.toMatch(/repeat\(4,266px\)|lg:wf-cx-(720\.5|386|1075)\b/);
  });

  // Pedido del usuario (03/12/2026): con cinco colecciones la composición del SVG Home se estira desde lg: la primera
  // sigue alta a la izquierda, la última alta a la derecha y el centro apila una tarjeta más.
  it('desde lg con cinco colecciones apila tres al centro y las altas de los costados llegan a la base de la última', async () => {
    addFifthCollection();
    renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
    const collections = await screen.findByRole('region', { name: 'Nuestras Colecciones' });
    const items = await within(collections).findAllByRole('listitem');
    const rowOf = (item) => item.style.getPropertyValue('--cover-row');
    expect(items).toHaveLength(5);
    expect(items[0].parentElement.style.getPropertyValue('--cover-rows')).toBe('5px auto 22px auto 22px auto 5px');
    expect(items[0]).toHaveClass('lg:col-start-1', 'lg:row-(--cover-row)');
    expect(items[4]).toHaveClass('lg:col-start-3', 'lg:row-(--cover-row)');
    expect([rowOf(items[0]), rowOf(items[4])]).toEqual(['1 / span 6', '1 / span 6']);
    for (const item of items.slice(1, 4)) expect(item).toHaveClass('lg:col-start-2', 'lg:aspect-569/333', 'lg:row-(--cover-row)');
    expect(items.slice(1, 4).map(rowOf)).toEqual(['2 / span 1', '4 / span 1', '6 / span 2']);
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
    for (const list of container.querySelectorAll('ul.animate-marquee')) expect(list).toHaveClass('motion-reduce:animate-none');
  });

  it('la franja se detiene bajo el cursor y un toque no la deja detenida', () => {
    render(<BrandStrip brands={[{ nombre: 'Levis', imagen: 'site/marca-levis' }]} />);
    const strip = screen.getByRole('list', { name: 'Marcas' }).parentElement;
    const PAUSED = '*:[animation-play-state:paused]';

    tap(strip);
    expect(strip).not.toHaveClass(PAUSED);

    fireEvent.pointerEnter(strip, { pointerType: 'mouse' });
    expect(strip).toHaveClass(PAUSED);
    fireEvent.pointerLeave(strip, { pointerType: 'mouse' });
    expect(strip).not.toHaveClass(PAUSED);
  });

  it('como en el SVG Home, «Favoritos» se centra sobre la tarjeta central, a la izquierda de «Algunos de Nuestros»', async () => {
    renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
    const title = await screen.findByRole('heading', { level: 2, name: /Favoritos/ });
    expect(title).toHaveClass('lg:wf-cx-739');
    expect(within(title).getByText('Favoritos')).toHaveClass('lg:-translate-x-[15.5px]');
    expect(within(title).getByText('Algunos de Nuestros').className).not.toMatch(/translate/);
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
    // Invisibles y no ocultas: así la que sale puede desvanecerse en su lugar en vez de desaparecer de un cuadro al otro.
    for (const card of outerCards) expect(card.parentElement).toHaveClass('max-lg:invisible');
    expect(within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` }).parentElement).not.toHaveClass('max-lg:invisible');
    expect(carousel.innerHTML).not.toMatch(/max-lg:hidden/);
  });

  // Pedido del usuario (12/12/2026): «No deja cambiar manualmente, se debe esperar». El carrusel queda quieto hasta que se
  // lo cambia (como el del carrito, #95) y responde al gesto, al clic y a las flechas aunque una carta siga moviéndose.
  describe('carrusel de favoritos a mano', () => {
    const mockBelowLg = (belowLg) => {
      window.matchMedia = (query) => ({ matches: query === '(width < 64rem)' && belowLg, addEventListener: () => {}, removeEventListener: () => {} });
    };
    // direction 1: el pulgar va hacia la izquierda; -1: hacia la derecha.
    const swipe = (target, direction) => {
      fireEvent.pointerDown(target, { clientX: 300 });
      fireEvent.pointerUp(target, { clientX: 300 - direction * 100 });
    };
    const renderFavorites = async () => {
      const featured = featuredProducts();
      renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
      const carousel = await screen.findByRole('region', { name: /Favoritos/ });
      await within(carousel).findByRole('link', { name: featured[0].titulo });
      const centerLink = () => within(carousel).getByRole('link', { current: true });
      return { carousel, featured, centerLink };
    };

    afterEach(() => {
      vi.useRealTimers();
      delete window.matchMedia;
    });

    it('no avanza solo: la prenda del centro sigue ahí con el tiempo', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout'], shouldAdvanceTime: true });
      const { featured, centerLink } = await renderFavorites();

      act(() => vi.advanceTimersByTime(IDLE_WAIT_MS));
      expect(centerLink()).toHaveAccessibleName(featured[0].titulo);
    });

    it('bajo lg el pulgar hacia la izquierda trae la siguiente, hacia la derecha la anterior, y da la vuelta', async () => {
      mockBelowLg(true);
      const { featured, centerLink } = await renderFavorites();

      swipe(centerLink(), 1);
      expect(centerLink()).toHaveAccessibleName(featured[1].titulo);
      swipe(centerLink(), -1);
      swipe(centerLink(), -1);
      expect(centerLink()).toHaveAccessibleName(featured.at(-1).titulo);
    });

    it('el clic que suelta un deslizamiento no abre la prenda del centro', async () => {
      mockBelowLg(true);
      const { centerLink } = await renderFavorites();

      swipe(centerLink(), 1);
      const navigation = vi.fn((event) => event.defaultPrevented);
      centerLink().addEventListener('click', navigation);
      fireEvent.click(centerLink(), { detail: 1 });
      expect(navigation).toHaveReturnedWith(true);
    });

    // El clic anulado no abre la ficha: un select_item ahí contaría una prenda que nadie abrió (RF-25).
    it('el clic que suelta un deslizamiento sobre la prenda del centro no registra select_item', async () => {
      mockBelowLg(true);
      acceptGa4();
      onTestFinished(resetGa4);
      const { centerLink } = await renderFavorites();

      swipe(centerLink(), 1);
      fireEvent.click(centerLink(), { detail: 1 });
      expect(gaEvent('select_item')).toBeUndefined();
    });

    // La lateral que sale sigue montada (se desvanece en su lugar) y recibe el clic del mismo gesto.
    it('el clic que suelta un deslizamiento sobre una tarjeta lateral no la trae al centro', async () => {
      mockBelowLg(true);
      const { carousel, featured, centerLink } = await renderFavorites();
      const leftCard = within(carousel).getByRole('button', { name: `Ver ${featured.at(-1).titulo}` });

      swipe(leftCard, 1);
      fireEvent.click(leftCard, { detail: 1 });
      expect(centerLink()).toHaveAccessibleName(featured[1].titulo);
    });

    it('desde lg el gesto queda para pasar de página (pedido del 03/12/2026) y el carrusel no se mueve', async () => {
      mockBelowLg(false);
      const { featured, centerLink } = await renderFavorites();

      swipe(centerLink(), 1);
      expect(centerLink()).toHaveAccessibleName(featured[0].titulo);
    });

    it('las flechas del teclado cambian de prenda y el foco sigue a la del centro (WCAG 2.1.1)', async () => {
      const user = userEvent.setup();
      const { featured, centerLink } = await renderFavorites();

      act(() => centerLink().focus());
      await user.keyboard('{ArrowRight}');
      expect(centerLink()).toHaveAccessibleName(featured[1].titulo);
      expect(centerLink()).toHaveFocus();
      await user.keyboard('{ArrowLeft}{ArrowLeft}');
      expect(centerLink()).toHaveAccessibleName(featured.at(-1).titulo);
      expect(centerLink()).toHaveFocus();
    });

    it.each(['Alt', 'Meta', 'Control', 'Shift'])(
      'con %s presionada la flecha queda para el navegador y el carrusel no se mueve',
      async (modifier) => {
        const user = userEvent.setup();
        const { featured, centerLink } = await renderFavorites();

        act(() => centerLink().focus());
        await user.keyboard(`{${modifier}>}{ArrowLeft}{/${modifier}}`);
        expect(centerLink()).toHaveAccessibleName(featured[0].titulo);
      },
    );
  });

  describe('transición de cartas del carrusel', () => {
    // jsdom no calcula cajas: cada carta mide la caja de su posición en el SVG Home (x, y, ancho, alto).
    const SLOT_LEFT = {
      farLeft: 'lg:left-[calc(50%-753px-90px/var(--carousel-scale))]',
      nearLeft: 'lg:left-[calc(50%-393px-45px/var(--carousel-scale))]',
      center: 'lg:left-[calc(50%-127px)]',
      nearRight: 'lg:left-[calc(50%+139px+37px/var(--carousel-scale))]',
      farRight: 'lg:left-[calc(50%+405px+82px/var(--carousel-scale))]',
    };
    const WIREFRAME_BOXES = {
      [SLOT_LEFT.farLeft]: [-123, -94, 360, 547.5],
      [SLOT_LEFT.nearLeft]: [282, -28, 266, 404],
      [SLOT_LEFT.center]: [593, 0, 266, 342],
      [SLOT_LEFT.nearRight]: [896, -38, 266, 404],
      [SLOT_LEFT.farRight]: [1207, -99, 360, 547.5],
    };
    const wireframeBox = (element) =>
      Object.entries(WIREFRAME_BOXES).find(([slotClass]) => element.classList.contains(slotClass))?.[1] ?? [0, 0, 0, 0];

    // Desplazamiento de la página entre dos medidas y animaciones en curso: una carta animada se mide 40 px a la
    // derecha, 10 px abajo, 1,2 veces más ancha y 0,9 veces más baja, como la deja el transform a mitad de camino.
    // viewport.stretch achica o agranda las cajas como lo hace un cambio de ancho de la ventana.
    const scroll = { left: 0, top: 0 };
    const viewport = { stretch: 1 };
    const running = new Map();
    const LIVE_PULL = { x: 40, y: 10, scaleX: 1.2, scaleY: 0.9 };
    const windowSize = { width: window.innerWidth, height: window.innerHeight };

    beforeEach(() => {
      scroll.left = 0;
      scroll.top = 0;
      viewport.stretch = 1;
      running.clear();
      vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function measure() {
        const [left, top, width, height] = wireframeBox(this).map((value) => value * viewport.stretch);
        const pull = running.has(this) ? LIVE_PULL : { x: 0, y: 0, scaleX: 1, scaleY: 1 };
        return {
          left: left + width / 2 + pull.x - (width * pull.scaleX) / 2 + scroll.left,
          top: top + height / 2 + pull.y - (height * pull.scaleY) / 2 + scroll.top,
          width: width * pull.scaleX,
          height: height * pull.scaleY,
        };
      });
    });

    afterEach(() => {
      Object.assign(window, { innerWidth: windowSize.width, innerHeight: windowSize.height });
      vi.restoreAllMocks();
      vi.useRealTimers();
      delete Element.prototype.animate;
      delete Element.prototype.getAnimations;
      delete Element.prototype.currentCSSZoom;
      delete window.matchMedia;
    });

    const runAnimations = () => {
      const animate = vi.fn(function animate() {
        const animation = { cancel: vi.fn(() => running.delete(this)), finish: vi.fn(() => running.delete(this)) };
        running.set(this, animation);
        return animation;
      });
      Element.prototype.animate = animate;
      Element.prototype.getAnimations = function getAnimations() {
        return running.has(this) ? [running.get(this)] : [];
      };
      return animate;
    };

    const resizeWindow = ({ width = window.innerWidth, height = window.innerHeight }) => {
      Object.assign(window, { innerWidth: width, innerHeight: height });
      fireEvent(window, new Event('resize'));
    };

    const cardOf = (carousel, product) =>
      within(carousel).queryByRole('link', { name: product.titulo })?.parentElement ??
      within(carousel).getByRole('button', { name: `Ver ${product.titulo}` }).parentElement;
    const keyframesOf = (animate, card) => animate.mock.calls.findLast((_, index) => animate.mock.contexts[index] === card)?.[0];
    const photoOf = (card) => card.querySelector('img').parentElement;

    const renderCarousel = async () => {
      const featured = featuredProducts();
      renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
      const carousel = await screen.findByRole('region', { name: /Favoritos/ });
      await within(carousel).findByRole('link', { name: featured[0].titulo });
      return { carousel, featured };
    };

    // jsdom no evalúa Tailwind: bajo lg las cartas de los extremos tienen visibility: hidden, salvo mientras su fundido
    // de salida (que anima visibility) las muestra.
    const hideOuterCardsBelowLg = (isBelowLg = () => true) => {
      const computedStyle = window.getComputedStyle;
      vi.spyOn(window, 'getComputedStyle').mockImplementation((element, pseudo) => {
        const style = computedStyle(element, pseudo);
        if (!isBelowLg() || !element.classList.contains('max-lg:invisible') || running.has(element)) return style;
        return new Proxy(style, { get: (target, key) => (key === 'visibility' ? 'hidden' : Reflect.get(target, key)) });
      });
    };
    const animationsOf = (animate, card) => animate.mock.contexts.filter((context) => context === card).length;

    const translateOf = (transform) => transform.match(/^translate\((-?[\d.]+)px, (-?[\d.]+)px\)$/)?.slice(1).map(Number);

    // Pedido del 26/11/2026: sin giro ni achique a mitad del cambio, y sin scale, que estiraba el trazo de 3 px.
    it('cada carta se desliza a su caja nueva con translate y su tamaño real, con la curva y la duración de la carta, y en reposo no deja transformación', async () => {
      const user = userEvent.setup();
      const animate = vi.fn();
      Element.prototype.animate = animate;
      const { carousel, featured } = await renderCarousel();
      const incomingCard = within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` }).parentElement;

      await user.click(within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` }));

      expect(within(carousel).getByRole('link', { name: featured[1].titulo }).parentElement).toBe(incomingCard);
      const incomingMove = animate.mock.calls[animate.mock.contexts.indexOf(incomingCard)];
      expect(incomingMove[0]).toEqual([
        { transform: 'translate(303px, -38px)', width: '266px', height: '404px' },
        { transform: 'none', width: '266px', height: '342px' },
      ]);
      const moves = animate.mock.calls.filter(([keyframes]) => keyframes.at(-1).transform === 'none');
      expect(moves.length).toBeGreaterThanOrEqual(3);
      for (const [keyframes, options] of animate.mock.calls) {
        expect(options).toEqual({ duration: FEATURED_TRANSITION_MS, easing: FEATURED_EASING });
        const animated = new Set(keyframes.flatMap((frame) => Object.keys(frame)));
        expect([...animated].every((key) => ['transform', 'opacity', 'visibility', 'width', 'height'].includes(key))).toBe(true);
        expect(keyframes.map((frame) => frame.transform ?? '').join()).not.toMatch(/scale|rotate/);
        const last = keyframes.at(-1);
        expect(last.transform === 'none' || last.opacity !== undefined).toBe(true);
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

    it('desde lg el carrusel crece con el carril: escala las cartas y deja entre ellas los huecos del wireframe', async () => {
      // El carril es el contenedor del riel de cartas; mide su ancho real con la escala de diseño (0,67).
      const lane = { width: 1528 * 0.67 };
      const measureCard = Element.prototype.getBoundingClientRect.getMockImplementation();
      Element.prototype.getBoundingClientRect.mockImplementation(function measure() {
        return this.firstElementChild?.classList.contains('[--carousel-scale:1]') ? { left: 0, top: 0, width: lane.width, height: 0 } : measureCard.call(this);
      });
      Object.defineProperty(Element.prototype, 'currentCSSZoom', { configurable: true, get: () => 0.67 });
      const { carousel, featured } = await renderCarousel();
      const centerCard = cardOf(carousel, featured[0]);
      const track = centerCard.parentElement;
      const scale = () => Number(track.style.getPropertyValue('--carousel-scale'));

      expect(track).toHaveClass('lg:[zoom:var(--carousel-scale)]');
      // Las cartas extremas cuelgan 111,5 px bajo el carril: el margen completa lo que crecen al escalar y el título
      // siguiente queda a la distancia del SVG.
      expect(track).toHaveClass('lg:mt-[calc(28px/var(--carousel-scale)+51px)]', 'lg:mb-[calc(111.5px-111.5px/var(--carousel-scale))]');
      expect(centerCard).toHaveClass(SLOT_LEFT.center);
      expect(cardOf(carousel, featured[1])).toHaveClass(SLOT_LEFT.nearRight);
      expect(carousel.innerHTML).not.toMatch(/lg:wf-cx-(57|415|726|1029|1387)\b/);
      // La carta extrema izquierda arranca fuera de la pantalla en la misma proporción que en el SVG (123 de 360 px).
      expect(scale()).toBeCloseTo((1528 - 180) / 1260);

      lane.width = 2866 * 0.67;
      resizeWindow({ width: 1920 });
      expect(scale()).toBeCloseTo((2866 - 180) / 1260);
    });

    it('mide las cajas sin el zoom de la escala, que el transform vuelve a aplicar', async () => {
      const user = userEvent.setup();
      const animate = vi.fn();
      Element.prototype.animate = animate;
      Object.defineProperty(Element.prototype, 'currentCSSZoom', { configurable: true, get: () => 0.5 });
      const { carousel, featured } = await renderCarousel();
      const incomingCard = cardOf(carousel, featured[1]);

      await user.click(within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` }));

      expect(keyframesOf(animate, incomingCard)[0].transform).toBe('translate(606px, -76px)');
    });

    // fireEvent no pasa el puntero por el carrusel: entre las dos medidas no hay otro render que vuelva a medir.
    it('mide cada carta respecto del carril, así el desplazamiento de la página entre dos medidas no cuenta', async () => {
      const animate = vi.fn();
      Element.prototype.animate = animate;
      const { carousel, featured } = await renderCarousel();
      const incomingCard = cardOf(carousel, featured[1]);
      scroll.left = 100;
      scroll.top = 50;

      fireEvent.click(within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` }));

      expect(keyframesOf(animate, incomingCard)[0].transform).toBe('translate(303px, -38px)');
    });

    it('vuelve a medir las cartas cuando cambia el tamaño de la ventana, así el cambio siguiente no arranca de las cajas viejas', async () => {
      const animate = vi.fn();
      Element.prototype.animate = animate;
      const { carousel, featured } = await renderCarousel();
      const incomingCard = cardOf(carousel, featured[1]);
      viewport.stretch = 0.5;

      resizeWindow({ width: windowSize.width / 2 });
      fireEvent.click(within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` }));

      expect(keyframesOf(animate, incomingCard)[0].transform).toBe('translate(151.5px, -19px)');
    });

    it('si el ancho cambia a mitad de un cambio termina la animación y el siguiente arranca de la caja de reposo nueva', async () => {
      const user = userEvent.setup();
      const animate = runAnimations();
      const { carousel, featured } = await renderCarousel();
      const card = cardOf(carousel, featured[2]);
      await user.click(within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` }));
      const firstAnimation = running.get(card);
      viewport.stretch = 0.5;

      resizeWindow({ width: windowSize.width / 2 });
      fireEvent.click(within(carousel).getByRole('button', { name: `Ver ${featured[2].titulo}` }));

      expect(firstAnimation.finish).toHaveBeenCalled();
      expect(keyframesOf(animate, card)[0].transform).toBe('translate(151.5px, -19px)');
    });

    // En el móvil la barra de direcciones cambia solo el alto al hacer scroll; las cajas dependen solo del ancho.
    it('un cambio de alto solo no corta la animación en curso', async () => {
      const user = userEvent.setup();
      runAnimations();
      const { carousel, featured } = await renderCarousel();
      const card = cardOf(carousel, featured[2]);
      await user.click(within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` }));
      const animation = running.get(card);

      resizeWindow({ height: windowSize.height - 80 });

      expect(animation.finish).not.toHaveBeenCalled();
      expect(running.get(card)).toBe(animation);
    });

    it('tras un cambio de ancho, un cambio de alto solo tampoco corta la animación en curso', async () => {
      const user = userEvent.setup();
      runAnimations();
      const { carousel, featured } = await renderCarousel();
      const card = cardOf(carousel, featured[2]);
      viewport.stretch = 0.5;
      resizeWindow({ width: windowSize.width / 2 });
      await user.click(within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` }));
      const animation = running.get(card);

      resizeWindow({ height: windowSize.height - 80 });

      expect(animation.finish).not.toHaveBeenCalled();
      expect(running.get(card)).toBe(animation);
    });

    it('mientras una carta se anima guarda su caja de reposo y no la que deforma el transform', async () => {
      const user = userEvent.setup();
      const animate = runAnimations();
      const { carousel, featured } = await renderCarousel();
      const card = cardOf(carousel, featured[2]);
      await user.click(within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` }));
      await user.hover(within(carousel).getByRole('link', { name: featured[1].titulo }));
      await user.unhover(within(carousel).getByRole('link', { name: featured[1].titulo }));
      running.clear();
      fireEvent.click(within(carousel).getByRole('button', { name: `Ver ${featured[2].titulo}` }));

      expect(keyframesOf(animate, card)[0]).toEqual({ transform: 'translate(303px, -38px)', width: '266px', height: '404px' });
    });

    it('un cambio a mitad de otro cancela la animación en curso y arranca desde donde se ve la carta', async () => {
      const user = userEvent.setup();
      const animate = runAnimations();
      const { carousel, featured } = await renderCarousel();
      const card = cardOf(carousel, featured[2]);

      await user.click(within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` }));
      const firstAnimation = running.get(card);
      await user.click(within(carousel).getByRole('button', { name: `Ver ${featured[2].titulo}` }));

      expect(firstAnimation.cancel).toHaveBeenCalled();
      // Arranca donde se veía: la caja de reposo anterior más el desvío y el tamaño que tenía la carta animada.
      const [, , centerWidth, centerHeight] = WIREFRAME_BOXES[SLOT_LEFT.center];
      const start = keyframesOf(animate, card)[0];
      const [dx, dy] = translateOf(start.transform);
      expect(dx).toBeCloseTo(303 + LIVE_PULL.x - (centerWidth * (LIVE_PULL.scaleX - 1)) / 2);
      expect(dy).toBeCloseTo(-38 + LIVE_PULL.y - (centerHeight * (LIVE_PULL.scaleY - 1)) / 2);
      expect(parseFloat(start.width)).toBeCloseTo(centerWidth * LIVE_PULL.scaleX);
      expect(parseFloat(start.height)).toBeCloseTo(centerHeight * LIVE_PULL.scaleY);
    });

    it('bajo lg cada deslizamiento cambia de prenda en el acto aunque la carta anterior siga animándose', async () => {
      window.matchMedia = (query) => ({ matches: query === '(width < 64rem)', addEventListener: () => {}, removeEventListener: () => {} });
      runAnimations();
      const { carousel, featured } = await renderCarousel();
      const swipeLeft = (target) => {
        fireEvent.pointerDown(target, { clientX: 300 });
        fireEvent.pointerUp(target, { clientX: 200 });
      };

      swipeLeft(cardOf(carousel, featured[0]));
      expect(running.size).toBeGreaterThan(0);
      swipeLeft(cardOf(carousel, featured[1]));
      expect(within(carousel).getByRole('link', { current: true })).toHaveAccessibleName(featured[2].titulo);
    });

    it('la prenda destacada crece un 30 % con la transición de las tarjetas y lo pasa a la siguiente (hot feature 26/11/2026)', async () => {
      const user = userEvent.setup();
      const { carousel, featured } = await renderCarousel();
      const strokeOf = (product) => photoOf(cardOf(carousel, product)).parentElement;
      expect(strokeOf(featured[0])).toHaveClass('transition-transform', 'lg:scale-130');
      // El giro y el crecimiento terminan junto con el desplazamiento de la carta, no a los 200 ms del tema.
      for (const product of featured) {
        expect(strokeOf(product).style.transitionDuration).toBe(`${FEATURED_TRANSITION_MS}ms`);
        expect(strokeOf(product).style.transitionTimingFunction).toBe(FEATURED_EASING);
      }
      expect(strokeOf(featured[1])).toHaveClass('transition-transform');
      expect(strokeOf(featured[1])).not.toHaveClass('lg:scale-130');

      await user.click(within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` }));

      expect(strokeOf(featured[1])).toHaveClass('lg:scale-130');
      expect(strokeOf(featured[0])).not.toHaveClass('lg:scale-130');
    });

    it('las cartas no cambian de lugar en el DOM al avanzar ni al retroceder: mover un nodo corta la transición de su recorte', async () => {
      const user = userEvent.setup();
      const { carousel, featured } = await renderCarousel();
      const track = cardOf(carousel, featured[0]).parentElement;
      const initialOrder = [...track.children];
      const keepsOrder = () => expect([...track.children].every((card, position) => card === initialOrder[position])).toBe(true);

      await user.click(within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` }));
      keepsOrder();
      await user.click(within(carousel).getByRole('button', { name: `Ver ${featured[0].titulo}` }));
      keepsOrder();
    });

    it('la foto de una carta que entra o sale del centro es el mismo nodo, así su recorte transiciona', async () => {
      const user = userEvent.setup();
      const { carousel, featured } = await renderCarousel();
      const leavingPhoto = photoOf(cardOf(carousel, featured[0]));
      const arrivingPhoto = photoOf(cardOf(carousel, featured[1]));

      await user.click(within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` }));

      expect(photoOf(cardOf(carousel, featured[0]))).toBe(leavingPhoto);
      expect(photoOf(cardOf(carousel, featured[1]))).toBe(arrivingPhoto);
      for (const photo of [leavingPhoto, arrivingPhoto]) {
        expect(photo).toHaveClass('lg:[clip-path:var(--card-clip)]');
        expect(photo.parentElement.parentElement.className).toMatch(/lg:\[--card-clip:var\(--clip-favorite-[a-z-]+\)\]/);
      }
    });

    it('con más de cinco favoritos la carta que entra aparece con un fundido y la que sale se desvanece en su lugar', async () => {
      const user = userEvent.setup();
      const animate = vi.fn();
      Element.prototype.animate = animate;
      const { carousel, featured } = await renderCarousel();
      expect(featured).toHaveLength(6);
      const entering = cardOf(carousel, featured[3]);
      const leaving = cardOf(carousel, featured[4]);
      expect(entering).toHaveAttribute('inert');
      expect(entering).toHaveClass('opacity-0');

      await user.click(within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` }));

      expect(entering).not.toHaveAttribute('inert');
      expect(entering).not.toHaveClass('opacity-0');
      expect(leaving).toHaveAttribute('inert');
      expect(keyframesOf(animate, entering)).toEqual([{ opacity: 0 }, { opacity: 1 }]);
      const leftInPlace = 'translate(-1330px, 5px)';
      expect(keyframesOf(animate, leaving)).toEqual([
        { transform: leftInPlace, opacity: 1, visibility: 'visible' },
        { transform: leftInPlace, opacity: 0, visibility: 'visible' },
      ]);
    });

    it('bajo lg la carta que sale por un lado se desvanece en su lugar y la que entra por el otro aparece con un fundido', async () => {
      hideOuterCardsBelowLg();
      const user = userEvent.setup();
      const animate = vi.fn();
      Element.prototype.animate = animate;
      const { carousel, featured } = await renderCarousel();
      const leaving = cardOf(carousel, featured.at(-1));
      const entering = cardOf(carousel, featured[2]);

      await user.click(within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` }));

      expect(leaving).toHaveClass('max-lg:invisible');
      const [from, to] = keyframesOf(animate, leaving);
      expect(from).toMatchObject({ opacity: 1, visibility: 'visible' });
      expect(to).toEqual({ ...from, opacity: 0 });
      expect(entering).not.toHaveClass('max-lg:invisible');
      expect(keyframesOf(animate, entering)).toEqual([{ opacity: 0 }, { opacity: 1 }]);
    });

    it('bajo lg la carta que ya se ocultó no vuelve a aparecer si la página se redibuja mientras se desvanece', async () => {
      hideOuterCardsBelowLg();
      const user = userEvent.setup();
      const animate = runAnimations();
      const { carousel, featured } = await renderCarousel();
      const leaving = cardOf(carousel, featured.at(-1));
      const carouselArea = leaving.parentElement.parentElement;

      await user.click(within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` }));
      expect(animationsOf(animate, leaving)).toBe(1);
      // Sacar el cursor redibuja sin mover ninguna carta mientras el fundido de salida sigue en curso.
      fireEvent.pointerLeave(carouselArea, { pointerType: 'mouse' });
      await user.click(within(carousel).getByRole('button', { name: `Ver ${featured[2].titulo}` }));

      expect(leaving).toHaveClass('opacity-0');
      expect(animationsOf(animate, leaving)).toBe(1);
    });

    it('al cruzar lg con un cambio de ancho las cartas extremas no reaparecen en el siguiente cambio', async () => {
      const width = { belowLg: false };
      hideOuterCardsBelowLg(() => width.belowLg);
      const animate = runAnimations();
      const { carousel, featured } = await renderCarousel();
      const outerLeft = cardOf(carousel, featured.at(-2));

      width.belowLg = true;
      viewport.stretch = 0.5;
      resizeWindow({ width: windowSize.width / 2 });
      // Un clic sin pasar el cursor, como el avance automático: ningún render entre el cambio de ancho y el movimiento.
      fireEvent.click(within(carousel).getByRole('button', { name: `Ver ${featured[2].titulo}`, hidden: true }));

      expect(outerLeft).toHaveClass('max-lg:invisible');
      expect(animationsOf(animate, outerLeft)).toBe(0);
    });

    it('con siete favoritos la carta que pasa de un lado oculto al otro no se anima', async () => {
      const user = userEvent.setup();
      const animate = vi.fn();
      Element.prototype.animate = animate;
      const seventh = db.products.find((product) => product.estado_publicacion === 'publicada' && !product.destacado);
      seventh.destacado = { ...featuredProducts()[0].destacado, orden: featuredProducts().length + 1 };
      const { carousel, featured } = await renderCarousel();
      expect(featured).toHaveLength(7);
      const crossing = cardOf(carousel, featured[4]);
      expect(crossing).toHaveAttribute('inert');

      await user.click(within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` }));

      expect(crossing).toHaveAttribute('inert');
      expect(keyframesOf(animate, crossing)).toBeUndefined();
    });

    it('una transición CSS que ya corre al montar no rompe la medida de las cartas', async () => {
      // Con movimiento reducido la hoja global da a todo una transición de 0,01 ms, así que poner la escala del carril
      // al montar ya deja una transición de left en cada carta antes de su primera medida.
      Element.prototype.getAnimations = () => [{ cancel: vi.fn(), finish: vi.fn() }];
      const { featured } = await renderCarousel();
      await act(async () => {});

      // Se consulta de nuevo: si la medida falla, el límite de errores de la ruta reemplaza el carrusel ya encontrado.
      const carousel = screen.getByRole('region', { name: /Favoritos/ });
      expect(within(carousel).getByRole('link', { name: featured[0].titulo })).toHaveAttribute('aria-current', 'true');
    });

    it('con movimiento reducido no rota sola ni anima el cambio de carta', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      const user = userEvent.setup();
      const animate = vi.fn();
      Element.prototype.animate = animate;
      window.matchMedia = (query) => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        addEventListener: () => {},
        removeEventListener: () => {},
      });
      const { carousel, featured } = await renderCarousel();

      act(() => vi.advanceTimersByTime(IDLE_WAIT_MS));
      expect(within(carousel).getByRole('link', { name: featured[0].titulo })).toHaveAttribute('aria-current', 'true');

      await user.click(within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` }));

      expect(within(carousel).getByRole('link', { name: featured[1].titulo })).toHaveAttribute('aria-current', 'true');
      expect(animate).not.toHaveBeenCalled();
    });
  });

  it('registra view_item_list de destacados sin pedir consentimiento (RF-25)', async () => {
    renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
    await waitFor(() => expect(db.events.map((event) => event.tipo)).toContain('view_item_list'));
    // El registro propio solo guarda tipo, prenda y campaña (eventoSchema del Core API); la lista y las prendas van a GA4.
    expect(db.events.find((event) => event.tipo === 'view_item_list')).not.toHaveProperty('items');
  });

  describe('con el aviso de cookies aceptado', () => {
    afterEach(resetGa4);

    it('manda a GA4 view_item_list con la lista de destacados y sus prendas en orden (RF-25)', async () => {
      acceptGa4();
      renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
      await waitFor(() => expect(gaEvent('view_item_list')).toBeDefined());
      const event = gaEvent('view_item_list');
      expect(event.item_list_name).toBe('destacados');
      expect(event.items.map((item) => item.item_id)).toEqual(featuredProducts().map((product) => product.sku));
    });

    it('al abrir la prenda central manda select_item con esa prenda, la lista y su posición, también tras rotar el carrusel (RF-25)', async () => {
      const user = userEvent.setup();
      const [, second] = featuredProducts();
      acceptGa4();
      renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
      const carousel = await screen.findByRole('region', { name: /Favoritos/ });
      await user.click(await within(carousel).findByRole('button', { name: `Ver ${second.titulo}` }));
      await user.click(within(carousel).getByRole('link', { name: second.titulo }));
      expect(gaEvent('select_item')).toMatchObject({
        item_list_name: 'destacados',
        items: [{ item_id: second.sku, item_list_name: 'destacados', index: 1 }],
      });
    });
  });

  // Corrección del 12/12/2026 (captura «Nuestras Redes»): cada tarjeta muestra la última publicación de su red,
  // guardada en site.perfiles[].captura, en móvil y desde lg.
  it('enlaza los perfiles con la imagen de su última publicación en todos los anchos (RF-13)', async () => {
    renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
    const social = await screen.findByRole('region', { name: /Nuestras Redes/ });
    expect(social).toHaveAttribute('id', 'redes');
    for (const profile of db.site.perfiles) {
      expect(within(social).getAllByRole('link', { name: new RegExp(`@${profile.usuario}`) })[0]).toHaveAttribute(
        'href',
        profile.url,
      );
      const capture = within(social).getByRole('img', { name: profile.captura.texto_alternativo });
      expect(capture).toHaveAttribute('srcset', imageSrcSet(profile.captura.cloudinary_public_id));
      expect(capture.closest('a')).toHaveAttribute('href', profile.url);
      expect(capture.closest('a').parentElement.className).not.toMatch(/(^|\s)lg:hidden/);
    }
    const postImages = db.site.publicaciones.map((post) => imageSrcSet(post.imagen));
    expect([...social.querySelectorAll('img')].some((image) => postImages.includes(image.getAttribute('srcset')))).toBe(false);
  });

  it('titula «Mira lo último en / Nuestras Redes» y cada tarjeta lleva su red y «Ve más en nuestro perfil»', async () => {
    renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
    const social = await screen.findByRole('region', { name: 'Mira lo último en Nuestras Redes' });
    expect([...within(social).getByRole('heading', { level: 2 }).children].map((line) => line.textContent)).toEqual([
      'Mira lo último en',
      'Nuestras Redes',
    ]);
    const cards = within(social).getAllByRole('article');
    expect(cards.map((card) => within(card).getByRole('heading', { level: 3 }).textContent)).toEqual(['Instagram', 'Tik Tok']);
    for (const card of cards) expect(within(card).getByText('Ve más en nuestro perfil')).toBeInTheDocument();
  });

  it('las tarjetas entran con un fundido al llegar a la vista, solo con opacidad y desplazamiento', async () => {
    renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
    const social = await screen.findByRole('region', { name: /Nuestras Redes/ });
    const cards = within(social).getAllByRole('article').map((card) => card.closest('li'));
    for (const card of cards) expect(card).toHaveClass('transition-[opacity,translate]', 'opacity-0', 'translate-y-2');
    scrollToGridEnd();
    for (const card of cards) expect(card).not.toHaveClass('opacity-0', 'translate-y-2');
    expect(cards[1].className).toMatch(/(^|\s)delay-\d+/);
  });

  it('si la publicación no descarga, la tarjeta muestra el aviso en vez de una imagen rota', async () => {
    renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
    const social = await screen.findByRole('region', { name: /Nuestras Redes/ });
    const [instagram] = db.site.perfiles;
    fireEvent.error(within(social).getByRole('img', { name: instagram.captura.texto_alternativo }));
    expect(await within(social).findByText('Aún no cargamos la última publicación de Instagram.')).toBeInTheDocument();
    expect(within(social).queryByRole('img', { name: instagram.captura.texto_alternativo })).toBeNull();
    expect(within(social).getByRole('img', { name: db.site.perfiles[1].captura.texto_alternativo })).toBeInTheDocument();
  });

  it('sin publicación cargada, la tarjeta lo dice en su lugar y sigue enlazando el perfil', async () => {
    for (const profile of db.site.perfiles) profile.captura = null;
    renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
    const social = await screen.findByRole('region', { name: /Nuestras Redes/ });
    expect(within(social).getByText('Aún no cargamos la última publicación de Instagram.')).toBeInTheDocument();
    expect(within(social).getByText('Aún no cargamos la última publicación de Tik Tok.')).toBeInTheDocument();
    expect([...social.querySelectorAll('img')].every((image) => image.getAttribute('src').startsWith('/assets/mascot/'))).toBe(true);
    expect(within(social).getAllByRole('link', { name: /^Abrir .+ de @/ })).toHaveLength(db.site.perfiles.length);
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

  it('para buscadores se titula con la marca y publica la organización y la búsqueda del catálogo', async () => {
    renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/?utm_source=instagram' });
    const brand = db.site.bloques.seo.titulo;

    await waitFor(() => expect(canonicalUrl()).toBe(`${env.siteUrl}/`));
    expect(document.title).toBe(brand);
    expect(jsonLdOfType('Organization')).toMatchObject({ name: brand, url: `${env.siteUrl}/` });
    expect(jsonLdOfType('WebSite').potentialAction.target.urlTemplate).toBe(`${env.siteUrl}/catalogo?q={search_term_string}`);
  });
});

// jsdom no evalúa Tailwind: estas pruebas fijan las clases del lienzo de 892 px; la medida en navegador contra
// «01 · Home — MÓVIL» va en la tabla de Playwright del PR.
describe('LandingPage bajo lg (cambio 43, «01 · Home — MÓVIL»)', () => {
  const renderLanding = () => renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
  const mobileClasses = (element) => (element.getAttribute('class') ?? '').split(/\s+/).filter((name) => name.startsWith('md:'));

  it('la portada se dibuja en el lienzo de 892 px, sin clases md: que la deformen entre 768 y 1023 px', async () => {
    const { container } = renderLanding();
    const hero = await screen.findByRole('region', { name: 'Portada' });
    expect(hero.closest('.mobile-canvas')).not.toBeNull();
    await screen.findByRole('region', { name: /Nuestras Redes/ });
    for (const element of container.querySelectorAll('*')) expect(mobileClasses(element)).toEqual([]);
  });

  it('la portada mide 471 px bajo la barra y el gato y el nombre van en sus cajas del wireframe móvil', async () => {
    renderLanding();
    const hero = await screen.findByRole('region', { name: 'Portada' });
    const mascot = hero.querySelector('img[src="/assets/mascot/logo-logosinfondo.webp"]');
    expect(mascot.closest('.isolate')).toHaveClass('max-lg:h-[471px]');
    expect(mascot).toHaveClass('absolute', 'max-lg:top-[21px]', 'max-lg:w-[415px]');
    expect(screen.getByRole('heading', { level: 1 })).toHaveClass('absolute', 'max-lg:text-[40px]');
    for (const element of hero.querySelectorAll('*')) expect(mobileClasses(element)).toEqual([]);
  });

  it('la franja de marcas tiene el grosor de 76 px del wireframe móvil y los logos su tamaño de escritorio', async () => {
    renderLanding();
    const list = await screen.findByRole('list', { name: 'Marcas' });
    expect(list.parentElement).toHaveClass('absolute', 'max-lg:top-[478.7px]', 'h-[76px]');
    expect(list.className).not.toMatch(/zoom/);
  });

  describe('carrusel de categorías', () => {
    beforeEach(() => {
      window.matchMedia = (query) => ({ matches: query === '(width < 64rem)', addEventListener: () => {}, removeEventListener: () => {} });
    });
    afterEach(() => {
      delete window.matchMedia;
    });

    const renderCategories = async () => {
      const { router } = renderLanding();
      const categories = await screen.findByRole('region', { name: 'Nuestras Categorías' });
      await within(categories).findAllByRole('link', { name: /Ver más/ });
      const cards = within(categories).getAllByRole('listitem');
      return { categories, cards, router };
    };
    const LEFT_BOX = 'max-lg:translate-x-[calc(-313px_-_196px)]';
    const RIGHT_BOX = 'max-lg:translate-x-[calc(751px_-_196px)]';
    const isCentered = (card) => {
      expect(card).toHaveClass('max-lg:left-[196px]', 'max-lg:w-[500px]', 'max-lg:h-[650px]');
      expect(card.className).not.toMatch(/max-lg:(translate|scale)-/);
    };

    it('deja la primera al centro, la última asomando a la izquierda y la segunda a la derecha, en loop', async () => {
      const { cards } = await renderCategories();
      isCentered(cards[0]);
      expect(cards[1]).toHaveClass(RIGHT_BOX, 'max-lg:translate-y-[31px]', 'max-lg:scale-x-[calc(458/500)]', 'max-lg:scale-y-[calc(594/650)]', 'max-lg:opacity-70');
      expect(cards.at(-1)).toHaveClass(LEFT_BOX, 'max-lg:translate-y-[29px]', 'max-lg:scale-x-[calc(454/500)]', 'max-lg:scale-y-[calc(588/650)]', 'max-lg:opacity-80');
      for (const card of cards.slice(2, -1)) expect(card).toHaveClass('max-lg:invisible');
    });

    // DISENO.md §Movimiento: nada anima la posición ni el tamaño; la caja de cada lugar se arma con translate y scale.
    it('al pasar a la vecina las cartas se deslizan con transform, la que sale se desvanece en su lugar y la que entra aparece con un fundido', async () => {
      const { cards } = await renderCategories();
      const leaving = cards.at(-1);
      const entering = cards[2];

      fireEvent.pointerDown(cards[0].parentElement, { clientX: 600, pointerId: 1 });
      fireEvent.pointerUp(cards[0].parentElement, { clientX: 300, pointerId: 1 });

      isCentered(cards[1]);
      expect(cards[1]).toHaveClass('max-lg:transition-[translate,scale,opacity,visibility]');
      expect(cards[0]).toHaveClass(LEFT_BOX, 'max-lg:transition-[translate,scale,opacity,visibility]');
      expect(leaving).toHaveClass(LEFT_BOX, 'max-lg:invisible', 'max-lg:opacity-0', 'max-lg:transition-[opacity,visibility]');
      expect(entering).toHaveClass(RIGHT_BOX, 'max-lg:opacity-70', 'max-lg:transition-[opacity,visibility]');
      expect(entering).not.toHaveClass('max-lg:invisible');
      for (const card of cards) expect(card.className).not.toMatch(/transition-\[[^\]]*(left|top|width|height)/);
    });

    it('la barra de avance marca la categoría al centro y cada tramo la trae con el teclado', async () => {
      const user = userEvent.setup();
      const { categories, cards } = await renderCategories();
      const steps = within(categories).getAllByRole('button', { name: /^Mostrar / });
      expect(steps).toHaveLength(cards.length);
      expect(steps[0]).toHaveAttribute('aria-pressed', 'true');

      steps[2].focus();
      await user.keyboard('{Enter}');

      expect(steps[2]).toHaveAttribute('aria-pressed', 'true');
      expect(steps[0]).toHaveAttribute('aria-pressed', 'false');
      isCentered(cards[2]);
      expect(cards[2]).not.toHaveClass('max-lg:invisible');
    });

    it('en un salto de dos lugares las que cruzan de lado aparecen con un fundido y la central se desvanece en el centro', async () => {
      const { categories, cards } = await renderCategories();
      const FADE = 'max-lg:transition-[opacity,visibility]';
      const SLIDE = 'max-lg:transition-[translate,scale,opacity,visibility]';
      const animate = vi.fn();
      Element.prototype.animate = animate;
      onTestFinished(() => delete Element.prototype.animate);

      fireEvent.click(within(categories).getAllByRole('button', { name: /^Mostrar / })[2]);

      expect(cards[1]).toHaveClass(LEFT_BOX, FADE);
      expect(cards[3]).toHaveClass(RIGHT_BOX, FADE);
      for (const card of [cards[1], cards[3]]) expect(card).not.toHaveClass(SLIDE);
      expect(cards[0]).toHaveClass('max-lg:invisible', FADE);
      isCentered(cards[0]);
      // Cambian de lado sin cruzar la pantalla: entran desde opacidad 0 en la caja nueva, no aparecen de golpe.
      const crossing = animate.mock.contexts;
      expect(crossing).toHaveLength(2);
      expect(crossing).toEqual(expect.arrayContaining([cards[1], cards[3]]));
      for (const [keyframes] of animate.mock.calls) expect(keyframes).toEqual([{ opacity: 0, offset: 0 }]);

      // Un render sin movimiento no repite el fundido.
      fireEvent.click(within(categories).getAllByRole('button', { name: /^Mostrar / })[2]);
      expect(animate).toHaveBeenCalledTimes(2);
    });

    it('al deslizar con el dedo pasa a la vecina y ese gesto no abre el catálogo', async () => {
      const { categories, cards, router } = await renderCategories();
      const list = cards[0].parentElement;
      const link = within(cards[0]).getByRole('link');

      fireEvent.pointerDown(link, { clientX: 600, pointerId: 1 });
      fireEvent.pointerUp(link, { clientX: 300, pointerId: 1 });
      fireEvent.click(link, { detail: 1 });

      expect(router.state.location.pathname).toBe('/');
      isCentered(cards[1]);

      fireEvent.pointerDown(list, { clientX: 300, pointerId: 1 });
      fireEvent.pointerUp(list, { clientX: 600, pointerId: 1 });
      isCentered(cards[0]);
      expect(within(categories).getAllByRole('button', { name: /^Mostrar / })[0]).toHaveAttribute('aria-pressed', 'true');
    });

    // Desde lg son cuatro columnas fijas: el gesto de dos dedos del trackpad queda para el atrás/adelante del navegador.
    it('desde lg no toma el gesto horizontal del trackpad ni el deslizamiento', async () => {
      delete window.matchMedia;
      const { cards } = await renderCategories();
      const list = cards[0].parentElement;

      expect(fireEvent.wheel(list, { deltaX: 60, deltaY: 0 })).toBe(true);
      fireEvent.pointerDown(list, { clientX: 600, pointerId: 1 });
      fireEvent.pointerUp(list, { clientX: 300, pointerId: 1 });
      isCentered(cards[0]);
    });

    it('un toque sin deslizar sigue abriendo el catálogo de la categoría', async () => {
      const { cards, router } = await renderCategories();
      const link = within(cards[0]).getByRole('link');
      fireEvent.pointerDown(link, { clientX: 300, pointerId: 1 });
      fireEvent.pointerUp(link, { clientX: 303, pointerId: 1 });
      fireEvent.click(link);
      await waitFor(() => expect(router.state.location.pathname).toBe('/catalogo'));
    });
  });

  it('en favoritos las vecinas giran como en el wireframe y la central ya tiene su tamaño, sin crecer', async () => {
    const featured = featuredProducts();
    renderLanding();
    const carousel = await screen.findByRole('region', { name: /Favoritos/ });
    const center = await within(carousel).findByRole('link', { name: featured[0].titulo });
    const right = within(carousel).getByRole('button', { name: `Ver ${featured[1].titulo}` }).parentElement;
    const left = within(carousel).getByRole('button', { name: `Ver ${featured.at(-1).titulo}` }).parentElement;

    expect(center.parentElement.parentElement).toHaveClass('max-lg:w-[451px]', 'max-lg:h-[582px]');
    expect(right).toHaveClass('max-lg:[--card-turn:8.303deg]');
    expect(left).toHaveClass('max-lg:[--card-turn:-12.233deg]');
    expect(right.querySelector('img').parentElement.parentElement).toHaveClass('rotate-(--card-turn)');
  });

  it('los títulos miden 70 px bajo lg, la bajada de Redes 50 px y «Ver catálogo» va en DM Sans de 40 px', async () => {
    renderLanding();
    await screen.findByRole('region', { name: 'Nuestras Colecciones' });
    const mobileSize = (element) => element.className.match(/(?:^|\s)(?:max-lg:)?text-\[(\d+(?:\.\d+)?)px\]/)?.[1];
    for (const name of ['Nuestras Categorías', 'Nuestras Colecciones']) expect(mobileSize(screen.getByRole('heading', { level: 2, name }))).toBe('70');
    const [favoriteIntro, favoriteName] = screen.getByRole('heading', { level: 2, name: /Favoritos/ }).children;
    expect([mobileSize(favoriteIntro), mobileSize(favoriteName)]).toEqual(['70', '70']);
    const [socialIntro, socialName] = screen.getByRole('heading', { level: 2, name: /Nuestras Redes/ }).children;
    expect([mobileSize(socialIntro), mobileSize(socialName)]).toEqual(['50', '70']);
    expect(screen.getByRole('link', { name: 'Ver Catálogo' }).firstElementChild).toHaveClass('max-lg:font-sans', 'max-lg:font-semibold', 'max-lg:text-[40px]');
  });

  it('las colecciones son paralelogramos en cascada, sin rótulo visible, y el gato mide 447 px', async () => {
    renderLanding();
    const collections = await screen.findByRole('region', { name: 'Nuestras Colecciones' });
    const cards = within(collections).getAllByRole('listitem');
    expect(cards[0]).toHaveClass('max-lg:ml-[573.2px]');
    expect(cards[1]).toHaveClass('max-lg:ml-[299.8px]', 'max-lg:mt-[73.6px]');
    expect(cards[2]).toHaveClass('max-lg:ml-[19.2px]', 'max-lg:mt-[208px]');
    expect(cards[3]).toHaveClass('max-lg:-ml-[247px]', 'max-lg:mt-[284.2px]');
    for (const card of cards) {
      expect(within(card).getByRole('link')).toHaveClass('max-lg:[clip-path:var(--clip-collection-card)]');
      expect(card.querySelector('.font-heading')).toHaveClass('max-lg:sr-only');
    }
    expect(collections.querySelector('img[src="/assets/mascot/gato-acostado.webp"]').closest('[aria-hidden]')).toHaveClass('max-lg:w-[447px]');
  });

  // Re-QA de la PR #68 (low): bajo lg el clip-path recorta el outline del enlace y el degradé táctil ya está siempre visible,
  // así que el foco de teclado no se veía. El trazo va en el li con drop-shadow, que sigue la forma recortada sin cambiar
  // cajas, y el li sube sobre la tarjeta que lo tapa en la cascada.
  it('bajo lg la tarjeta de colección con foco de teclado muestra un trazo que sigue el paralelogramo', async () => {
    renderLanding();
    const collections = await screen.findByRole('region', { name: 'Nuestras Colecciones' });
    for (const card of within(collections).getAllByRole('listitem')) {
      expect(card).toHaveClass('max-lg:has-focus-visible:focus-stroke', 'max-lg:has-focus-visible:z-10');
      expect(card.className).not.toMatch(/max-lg:has-focus-visible:(?:scale|[mwh]|p[trblxy]?)-/);
    }
  });

  it('las redes son una fila que se desliza: Instagram entera y Tik Tok asomando a su lado, del mismo tamaño', async () => {
    renderLanding();
    const social = await screen.findByRole('region', { name: /Nuestras Redes/ });
    const [instagram, tiktok] = within(social).getAllByRole('article').map((card) => card.closest('li'));
    expect(instagram.parentElement).toHaveClass('max-lg:flex', 'max-lg:snap-x', 'max-lg:overflow-x-auto');
    for (const card of [instagram, tiktok]) expect(card).toHaveClass('max-lg:w-[636px]', 'max-lg:shrink-0', 'max-lg:snap-start');
  });

  it('el aviso de carga va fuera del lienzo, como en Nosotros, y el lienzo recortado por fuera', async () => {
    renderLanding();
    expect(screen.getByRole('status').closest('.mobile-canvas')).toBeNull();
    const hero = await screen.findByRole('region', { name: 'Portada' });
    expect(hero.closest('.mobile-canvas').parentElement).toHaveClass('overflow-x-clip');
  });

  // El lienzo se dibuja a 360/892 del tamaño en el teléfono más angosto: un texto del lienzo debe medir 12 px reales ahí.
  it('el aviso de publicación pendiente y «Ve más en nuestro perfil» miden 12 px reales o más a 360 px', async () => {
    const mobileWireframeWidth = Number(
      readFileSync(path.resolve(import.meta.dirname, '../../styles/theme.css'), 'utf8').match(/--mobile-wireframe-width: (\d+);/)[1],
    );
    const realSizeAt360 = (element) => (Number(element.className.match(/max-lg:text-\[(\d+(?:\.\d+)?)px\]/)?.[1]) * 360) / mobileWireframeWidth;
    for (const profile of db.site.perfiles) profile.captura = null;
    renderLanding();
    const social = await screen.findByRole('region', { name: /Nuestras Redes/ });
    const texts = [...within(social).getAllByText(/^Aún no cargamos la última publicación de /), ...within(social).getAllByText('Ve más en nuestro perfil')];
    expect(texts).toHaveLength(4);
    for (const text of texts) expect(realSizeAt360(text)).toBeGreaterThanOrEqual(12);
  });

  it('la publicación llena su caja de 211 × 263 y su anillo de foco queda por dentro del recorte', async () => {
    renderLanding();
    const social = await screen.findByRole('region', { name: /Nuestras Redes/ });
    for (const profile of db.site.perfiles) {
      const capture = within(social).getByRole('img', { name: profile.captura.texto_alternativo });
      expect(capture).toHaveClass('size-full', 'object-cover');
      expect(capture.closest('a')).toHaveClass('focus-visible:outline-offset-[-3px]');
      expect(capture.closest('a').parentElement).toHaveClass('aspect-[211/263]');
    }
  });

  it('la flecha de cada red da 44 px reales de área táctil', async () => {
    renderLanding();
    const social = await screen.findByRole('region', { name: /Nuestras Redes/ });
    const arrows = within(social).getAllByRole('link', { name: /^Abrir .+ de @/ });
    expect(arrows).toHaveLength(db.site.perfiles.length);
    for (const arrow of arrows) expect(arrow).toHaveClass('tap-area');
  });

  it('los tramos de la barra de categorías conservan su área táctil', async () => {
    renderLanding();
    const categories = await screen.findByRole('region', { name: 'Nuestras Categorías' });
    for (const step of await within(categories).findAllByRole('button', { name: /^Mostrar / })) expect(step).toHaveClass('tap-area');
  });

  it('arrastrar una categoría con el mouse no inicia el arrastre nativo del enlace ni de la foto', async () => {
    window.matchMedia = (query) => ({ matches: query === '(width < 64rem)', addEventListener: () => {}, removeEventListener: () => {} });
    onTestFinished(() => delete window.matchMedia);
    renderLanding();
    const categories = await screen.findByRole('region', { name: 'Nuestras Categorías' });
    const [link] = await within(categories).findAllByRole('link', { name: /Ver más/ });
    expect(fireEvent.dragStart(link)).toBe(false);
    expect(fireEvent.dragStart(link.querySelector('img'))).toBe(false);
  });

  it('sin colecciones en la portada su lista no reserva alto bajo lg', async () => {
    db.site.colecciones_portada = [];
    renderLanding();
    const collections = await screen.findByRole('region', { name: 'Nuestras Colecciones' });
    const list = collections.querySelector('ul');
    expect(list).toBeEmptyDOMElement();
    expect(list).toHaveClass('max-lg:empty:hidden');
  });

  // Re-QA de la PR #68 (low): la cascada depende de que la lista sea grid en todos los anchos (una sola celda bajo lg) y
  // de que su alto salga de las tarjetas. Con lg:grid la lista queda block bajo lg y las tarjetas se apilan; con un alto o
  // alto mínimo fijo vuelve el hueco bajo la última tarjeta.
  it('bajo lg la lista de colecciones es grid y su alto termina en la última tarjeta', async () => {
    renderLanding();
    const collections = await screen.findByRole('region', { name: 'Nuestras Colecciones' });
    const list = collections.querySelector('ul');
    expect(list).toHaveClass('grid', 'max-lg:grid-cols-1');
    expect(list.className).not.toMatch(/(?:^|\s)lg:grid(?:\s|$)/);
    expect(list.className).not.toMatch(/(?:^|\s)(?:max-lg:)?(?:min-)?h-\[/);
  });

  // Hallazgo N1 de la re-QA de la PR #68: un alto fijo de cuatro tarjetas dejaba hueco con una a tres.
  it.each([1, 2, 3, 4, 5])('con %i colecciones la lista bajo lg mide hasta la base de su última tarjeta', async (count) => {
    addFifthCollection();
    db.site.colecciones_portada = db.site.colecciones_portada.slice(0, count);
    renderLanding();
    const collections = await screen.findByRole('region', { name: 'Nuestras Colecciones' });
    const cards = await within(collections).findAllByRole('listitem');
    expect(cards).toHaveLength(count);
    expect(cards[0].parentElement.className).not.toMatch(/max-lg:h-\[/);
    for (const card of cards) {
      expect(card).toHaveClass('max-lg:col-start-1', 'max-lg:row-start-1');
      expect(card).not.toHaveClass('max-lg:absolute');
    }
  });
});

// Pedido del usuario (2026-12-01): «Nuestras Colecciones» no parpadea ni cambia de orden. Cada tarjeta queda fija en su
// lugar del wireframe y el clic solo abre su colección. jsdom no evalúa Tailwind: el lugar se lee de las clases.
describe('«Nuestras Colecciones» fija en el lugar del wireframe', () => {
  // De la del fondo a la del frente de la cascada de «01 · Home — MÓVIL».
  const SLOT_CLASSES = ['max-lg:ml-[573.2px]', 'max-lg:ml-[299.8px]', 'max-lg:ml-[19.2px]', 'max-lg:-ml-[247px]'];
  const slotOf = (card) => SLOT_CLASSES.findIndex((slotClass) => card.classList.contains(slotClass));
  const visibleStyles = () => db.site.colecciones_portada.filter((card) => card.visible).map((card) => db.styles.find((style) => style.slug === card.estilo));

  beforeEach(() => {
    db.site.colecciones_portada = db.site.colecciones_portada.slice(0, 4);
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout'], shouldAdvanceTime: true });
    Element.prototype.animate = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
    delete Element.prototype.animate;
  });

  // Otros carruseles de la portada sí animan: solo cuentan las animaciones dentro de esta sección.
  const animatedInside = (section) => Element.prototype.animate.mock.contexts.filter((element) => section.contains(element));

  const renderCollections = async () => {
    const { router } = renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
    const collections = await screen.findByRole('region', { name: 'Nuestras Colecciones' });
    const cards = await within(collections).findAllByRole('listitem');
    const linkOf = (style) => within(collections).getByRole('link', { name: style.nombre });
    return { collections, cards, router, linkOf };
  };

  it('cada tarjeta ocupa su lugar en el orden de las tarjetas y la de más adelante queda encima', async () => {
    const { cards, linkOf } = await renderCollections();
    expect(cards.map(slotOf)).toEqual([0, 1, 2, 3]);
    expect(cards.map((card) => card.className.match(/(?:^|\s)z-(\d)(?:\s|$)/)?.[1])).toEqual(['1', '2', '3', '4']);
    expect(cards.map((card) => within(card).getByRole('link'))).toEqual(visibleStyles().map(linkOf));
  });

  it('no rota sola ni anima: con el tiempo las tarjetas siguen en su lugar', async () => {
    const { collections, cards } = await renderCollections();
    act(() => vi.advanceTimersByTime(IDLE_WAIT_MS));
    expect(cards.map(slotOf)).toEqual([0, 1, 2, 3]);
    expect(animatedInside(collections)).toEqual([]);
  });

  it('el clic en cualquier tarjeta abre su colección en el acto, sin moverla ni animarla', async () => {
    for (const [index, style] of visibleStyles().entries()) {
      const { collections, cards, router, linkOf } = await renderCollections();
      fireEvent.click(linkOf(style));
      expect(slotOf(cards[index])).toBe(index);
      expect(animatedInside(collections)).toEqual([]);
      await waitFor(() => expect(router.state.location.pathname).toBe(`/colecciones/${style.slug}`));
    }
  });

  it('con el teclado, Enter abre la colección de la tarjeta con foco', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { router, linkOf } = await renderCollections();
    const [firstStyle] = visibleStyles();

    linkOf(firstStyle).focus();
    await user.keyboard('{Enter}');

    await waitFor(() => expect(router.state.location.pathname).toBe(`/colecciones/${firstStyle.slug}`));
  });
});

// Pedido del usuario (2026-12-03): bajo lg la cascada conserva sus lugares del wireframe, rota solo cuando el pulgar la
// desliza y tocar una colección abre su ventana (captura del usuario: la foto con marco negro sobre la cascada y la X
// circular en su esquina). Desde lg nada cambia.
describe('«Nuestras Colecciones» bajo lg: cascada por gesto y ventana de la colección', () => {
  const SLOT_CLASSES = ['max-lg:ml-[573.2px]', 'max-lg:ml-[299.8px]', 'max-lg:ml-[19.2px]', 'max-lg:-ml-[247px]'];
  const slotOf = (card) => SLOT_CLASSES.findIndex((slotClass) => card.classList.contains(slotClass));
  const visibleCards = () => db.site.colecciones_portada.filter((card) => card.visible);
  const styleOf = (card) => db.styles.find((style) => style.slug === card.estilo);
  const mockMedia = ({ belowLg = true, reducedMotion = false } = {}) => {
    window.matchMedia = (query) => ({
      matches: (query === '(width < 64rem)' && belowLg) || (query === '(prefers-reduced-motion: reduce)' && reducedMotion),
      addEventListener: () => {},
      removeEventListener: () => {},
    });
  };
  // direction -1: el pulgar va hacia la izquierda; 1: hacia la derecha.
  const swipe = (target, direction) => {
    fireEvent.pointerDown(target, { clientX: 200 });
    fireEvent.pointerUp(target, { clientX: 200 + direction * 100 });
  };

  // Las cuatro tarjetas del SVG «01 · Home — MÓVIL»; con más, ver el describe siguiente.
  beforeEach(() => {
    db.site.colecciones_portada = db.site.colecciones_portada.slice(0, 4);
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout'], shouldAdvanceTime: true });
    Element.prototype.animate = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
    delete Element.prototype.animate;
    delete window.matchMedia;
  });

  const animationsInside = (section) =>
    Element.prototype.animate.mock.calls
      .map(([keyframes], call) => ({ element: Element.prototype.animate.mock.contexts[call], keyframes }))
      .filter(({ element }) => section.contains(element));

  const renderCollections = async () => {
    const { router } = renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
    const collections = await screen.findByRole('region', { name: 'Nuestras Colecciones' });
    const cards = await within(collections).findAllByRole('listitem');
    const list = cards[0].parentElement;
    const places = () => cards.map(slotOf);
    const cardControl = (card) => within(collections).getByRole('button', { name: styleOf(card).nombre });
    return { collections, cards, list, places, cardControl, router };
  };

  it('deslizar hacia la izquierda lleva cada colección al lugar siguiente y la del frente vuelve al fondo (loop)', async () => {
    mockMedia();
    const { list, places } = await renderCollections();
    expect(places()).toEqual([0, 1, 2, 3]);

    swipe(list, -1);
    expect(places()).toEqual([1, 2, 3, 0]);
    for (let step = 1; step < 4; step += 1) swipe(list, -1);
    expect(places()).toEqual([0, 1, 2, 3]);
  });

  it('deslizar hacia la derecha las devuelve al lugar anterior', async () => {
    mockMedia();
    const { list, places } = await renderCollections();

    swipe(list, 1);
    expect(places()).toEqual([3, 0, 1, 2]);
    swipe(list, -1);
    expect(places()).toEqual([0, 1, 2, 3]);
  });

  it('se queda quieta hasta que se desliza: no rota sola ni anima', async () => {
    mockMedia();
    const { collections, places } = await renderCollections();

    act(() => vi.advanceTimersByTime(IDLE_WAIT_MS));
    expect(places()).toEqual([0, 1, 2, 3]);
    expect(animationsInside(collections)).toEqual([]);
  });

  it('cada colección se desliza a su lugar nuevo y la que da la vuelta se desvanece donde estaba y reaparece en el fondo', async () => {
    mockMedia();
    const { collections, cards, list } = await renderCollections();

    swipe(list, -1);
    const animations = animationsInside(collections);
    expect(animations.map(({ element }) => element)).toEqual(cards);
    expectFadesAcross(animations[3].keyframes);
    for (const { keyframes } of animations.slice(0, 3)) expect(keyframes[0]).toHaveProperty('transform');
  });

  it('con movimiento reducido cambia de lugar sin animar', async () => {
    mockMedia({ reducedMotion: true });
    const { collections, list, places } = await renderCollections();

    swipe(list, -1);
    expect(places()).toEqual([1, 2, 3, 0]);
    expect(animationsInside(collections)).toEqual([]);
  });

  it('tocar una colección abre su ventana sobre la cascada con su foto, que lleva a su página', async () => {
    mockMedia();
    const { cards, places, cardControl, router } = await renderCollections();
    const card = visibleCards()[1];
    const style = styleOf(card);

    fireEvent.click(cardControl(card));
    const dialog = screen.getByRole('dialog', { name: style.nombre });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(places()).toEqual([0, 1, 2, 3]);
    expect(cards.every((item) => !item.contains(dialog))).toBe(true);
    const photoLink = within(dialog).getByRole('link', { name: style.nombre });
    expect(photoLink).toHaveAttribute('href', `/colecciones/${style.slug}`);
    expect(photoLink.querySelector('img')).toHaveAttribute('src', imageUrl(card.cloudinary_public_id, { width: 642 }));

    fireEvent.click(photoLink);
    await waitFor(() => expect(router.state.location.pathname).toBe(`/colecciones/${style.slug}`));
  });

  it('con la ventana abierta la cascada queda en su lugar rotado y deslizar no la mueve', async () => {
    mockMedia();
    const { list, places, cardControl } = await renderCollections();

    swipe(list, -1);
    fireEvent.click(cardControl(visibleCards()[0]));
    expect(places()).toEqual([1, 2, 3, 0]);
    swipe(list, -1);
    expect(places()).toEqual([1, 2, 3, 0]);
  });

  it('la ventana tiene la caja, el marco negro y la X circular de la captura, en px del lienzo de 892', async () => {
    mockMedia();
    const { cardControl } = await renderCollections();
    const [card] = visibleCards();

    fireEvent.click(cardControl(card));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveClass('absolute', 'top-[174.4px]', 'mx-auto', 'w-[642.4px]', 'h-[473.2px]');
    expect(within(dialog).getByRole('link')).toHaveClass('border-4', 'border-ink');
    const close = within(dialog).getByRole('button', { name: 'Cerrar' });
    expect(close).toHaveClass('tap-area', 'size-full');
    expect(close.parentElement).toHaveClass('absolute', 'top-[-24.4px]', 'left-[-22.4px]', 'size-[58.5px]');
    const circle = close.firstElementChild;
    expect(circle).toHaveClass('rounded-full', 'bg-ink', 'text-paper', 'size-full');
    expect(circle.querySelector('[style*="/assets/icons/x.svg"]')).not.toBeNull();
  });

  it('la X, Escape y un toque fuera cierran la ventana y el foco vuelve a la colección', async () => {
    mockMedia();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { cardControl } = await renderCollections();
    const [card] = visibleCards();
    const control = cardControl(card);

    await user.click(control);
    const close = within(screen.getByRole('dialog')).getByRole('button', { name: 'Cerrar' });
    expect(close).toHaveFocus();
    await user.click(close);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(control).toHaveFocus();

    await user.click(control);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(control).toHaveFocus();

    await user.click(control);
    fireEvent.click(screen.getByRole('dialog').previousElementSibling);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('la ventana aparece con un fundido y un leve zoom, y al cerrarse se desvanece antes de irse; el foco vuelve en el acto', async () => {
    mockMedia();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { cardControl } = await renderCollections();
    const control = cardControl(visibleCards()[0]);

    await user.click(control);
    const dialog = screen.getByRole('dialog');
    const windowItem = dialog.parentElement;
    expect(windowItem).toHaveClass('starting:opacity-0', 'data-closing:opacity-0');
    expect(dialog).toHaveClass('transition-[scale]', 'starting:scale-90', 'group-data-closing:scale-90');

    const exit = stubExitAnimation();
    await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }));
    expect(control).toHaveFocus();
    await expectFadesOut(windowItem, exit);
  });

  it('el foco no sale de la ventana con Tab', async () => {
    mockMedia();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { cardControl } = await renderCollections();
    const [card] = visibleCards();

    await user.click(cardControl(card));
    const dialog = screen.getByRole('dialog');
    await user.tab();
    expect(within(dialog).getByRole('link')).toHaveFocus();
    await user.tab();
    expect(within(dialog).getByRole('button', { name: 'Cerrar' })).toHaveFocus();
  });

  it('deslizar sobre una colección no abre su ventana', async () => {
    mockMedia();
    const { cardControl } = await renderCollections();
    const control = cardControl(visibleCards()[2]);

    swipe(control, -1);
    fireEvent.click(control, { detail: 1 });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  // Un deslizamiento táctil no dispara clic: la activación con teclado que llegue después no es parte del gesto.
  it('tras deslizar con el dedo, Enter sigue abriendo la ventana de la colección con foco', async () => {
    mockMedia();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { list, cardControl } = await renderCollections();
    const [card] = visibleCards();

    swipe(list, -1);
    act(() => cardControl(card).focus());
    await user.keyboard('{Enter}');
    expect(screen.getByRole('dialog', { name: styleOf(card).nombre })).toBeInTheDocument();
  });

  it('con el teclado se llega a cada colección y Enter abre su ventana (WCAG 2.1.1)', async () => {
    mockMedia();
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const { cards, cardControl } = await renderCollections();

    for (const [index, card] of visibleCards().entries()) {
      const control = cardControl(card);
      expect(cards[index]).toHaveClass('max-lg:has-focus-visible:z-10');
      if (index) await user.tab();
      else act(() => control.focus());
      expect(control).toHaveFocus();
      await user.keyboard('{Enter}');
      expect(screen.getByRole('dialog', { name: styleOf(card).nombre })).toBeInTheDocument();
      await user.keyboard('{Escape}');
      expect(control).toHaveFocus();
    }
  });

  it('desde lg sigue la grilla del wireframe: no rota y cada tarjeta es un enlace directo a su colección', async () => {
    mockMedia({ belowLg: false });
    const { collections, list, places, router } = await renderCollections();
    const [card] = visibleCards();
    const style = styleOf(card);

    swipe(list, -1);
    expect(places()).toEqual([0, 1, 2, 3]);
    expect(within(collections).queryAllByRole('button')).toEqual([]);
    fireEvent.click(within(collections).getByRole('link', { name: style.nombre }));
    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() => expect(router.state.location.pathname).toBe(`/colecciones/${style.slug}`));
  });
});

// Pedido del usuario (03/12/2026): con cinco colecciones y cuatro lugares en la cascada del SVG, la quinta
// espera detrás de la del fondo y entra a la cascada al deslizar; con el teclado sube al frente cuando recibe el foco.
describe('«Nuestras Colecciones» bajo lg con más colecciones que lugares en la cascada', () => {
  const SLOT_CLASSES = ['max-lg:ml-[573.2px]', 'max-lg:ml-[299.8px]', 'max-lg:ml-[19.2px]', 'max-lg:-ml-[247px]'];
  const placeOf = (card) => (card.classList.contains('z-0') ? 'detrás' : SLOT_CLASSES.findIndex((slotClass) => card.classList.contains(slotClass)));
  const swipeLeft = (target) => {
    fireEvent.pointerDown(target, { clientX: 200 });
    fireEvent.pointerUp(target, { clientX: 100 });
  };

  beforeEach(() => {
    window.matchMedia = (query) => ({ matches: query === '(width < 64rem)', addEventListener: () => {}, removeEventListener: () => {} });
    Element.prototype.animate = vi.fn();
  });

  afterEach(() => {
    delete window.matchMedia;
    delete Element.prototype.animate;
  });

  it('la quinta espera detrás de la del fondo, entra al deslizar y la del frente pasa detrás con un fundido', async () => {
    addFifthCollection();
    renderCatalogRoute({ path: '/', element: <LandingPage />, url: '/' });
    const collections = await screen.findByRole('region', { name: 'Nuestras Colecciones' });
    const cards = await within(collections).findAllByRole('listitem');
    expect(cards.map(placeOf)).toEqual([0, 1, 2, 3, 'detrás']);
    expect(cards[4]).toHaveClass('max-lg:ml-[573.2px]', 'max-lg:has-focus-visible:z-10');

    swipeLeft(cards[0].parentElement);
    expect(cards.map(placeOf)).toEqual([1, 2, 3, 'detrás', 0]);
    const animated = Element.prototype.animate.mock.calls.map(([keyframes], call) => [Element.prototype.animate.mock.contexts[call], keyframes]);
    expectFadesAcross(animated.find(([element]) => element === cards[3])[1]);

    for (let step = 1; step < cards.length; step += 1) swipeLeft(cards[0].parentElement);
    expect(cards.map(placeOf)).toEqual([0, 1, 2, 3, 'detrás']);
  });
});
