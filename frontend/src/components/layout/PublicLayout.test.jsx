import { act, fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, useParams } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CartProvider } from '@/context/CartContext';
import { useSwipe } from '@/features/landing/useSwipe';
import { SMOOTH_SCROLL_STATE } from '@/hooks/useScrollToHash';
import { db } from '@/mocks/db';
import { NotFound } from './NotFound';
import { PublicLayout } from './PublicLayout';

function CollectionTitle() {
  return <h1>{useParams().slug}</h1>;
}

function HomeWithCarousel() {
  return (
    <>
      <h1>Inicio</h1>
      <ul aria-label="Carrusel" {...useSwipe(() => {})} />
    </>
  );
}

function renderLayout(url = '/') {
  const router = createMemoryRouter(
    [
      {
        path: '/',
        element: <PublicLayout />,
        children: [
          { index: true, element: <HomeWithCarousel /> },
          { path: 'catalogo', element: <h1>Catálogo</h1> },
          { path: 'colecciones/:slug', element: <CollectionTitle /> },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
    { initialEntries: [url] },
  );
  render(
    <CartProvider>
      <RouterProvider router={router} />
    </CartProvider>,
  );
  return router;
}

afterEach(() => {
  vi.restoreAllMocks();
  delete document.documentElement.dataset.livePreview;
});

describe('PublicLayout', () => {
  it('de una colección a otra la página entra de nuevo con el fundido; abrir una prenda no la vuelve a montar', async () => {
    const router = renderLayout('/colecciones/streetwear');
    const main = screen.getByRole('main');
    expect(main).toHaveClass('[&>*]:animate-fade-in');
    const firstPage = await screen.findByRole('heading', { name: 'streetwear' });

    await act(() => router.navigate('/colecciones/streetwear?prenda=1'));
    expect(screen.getByRole('heading', { name: 'streetwear' })).toBe(firstPage);

    await act(() => router.navigate('/colecciones/deportivos'));
    const secondPage = screen.getByRole('heading', { name: 'deportivos' });
    expect(secondPage).not.toBe(firstPage);
    expect(secondPage.parentElement).toBe(main);
  });

  it('dentro de la vista en vivo del panel marca la página para ocultar su barra nativa', () => {
    vi.spyOn(window, 'top', 'get').mockReturnValue({});
    renderLayout();

    expect(document.documentElement).toHaveAttribute('data-live-preview');
  });

  it('abierta directamente conserva la barra nativa del navegador', () => {
    renderLayout();

    expect(document.documentElement).not.toHaveAttribute('data-live-preview');
  });

  it('al salir de la 404 vuelven la barra y el pie', async () => {
    const router = renderLayout('/no-existe');
    expect(await screen.findByRole('heading', { name: 'ERROR 404' })).toBeInTheDocument();
    expect(screen.queryByRole('banner')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Saltar al contenido' })).not.toBeInTheDocument();

    await act(() => router.navigate('/'));

    expect(await screen.findByRole('heading', { name: 'Inicio' })).toBeInTheDocument();
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Saltar al contenido' })).toBeInTheDocument();
  });
});

// Pedido del 03/12/2026: con dos dedos en el trackpad se pasa a la página vecina del menú, como pasar pantallas en una app.
describe('PublicLayout: pasar de página con el gesto de dos dedos del trackpad', () => {
  const [firstStyle, secondStyle] = db.styles;
  const PAGES = ['/', '/catalogo', `/colecciones/${firstStyle.slug}`, `/colecciones/${secondStyle.slug}`];
  // Cada evento lleva su hora, a 60 Hz como el trackpad: con el reloj real una máquina cargada separa los eventos.
  let clock = 0;
  const wheel = (target, deltaX, deltaY = 0) => {
    clock += 16;
    const event = new WheelEvent('wheel', { deltaX, deltaY, bubbles: true, cancelable: true });
    Object.defineProperty(event, 'timeStamp', { value: clock });
    return fireEvent(target, event);
  };
  // Lo que manda el trackpad: el arrastre y luego la inercia. deltaX > 0 es deslizar los dedos hacia la izquierda.
  const swipe = (target, direction) => [12, 20, 25, 18, 9, 4, 2, 1].map((delta) => wheel(target, direction * delta));
  const endGesture = () => {
    clock += 500;
    return act(async () => {});
  };

  beforeEach(() => {
    db.site.colecciones_portada = [firstStyle, secondStyle].map((style, index) => ({
      estilo: style.slug,
      cloudinary_public_id: `products/${style.slug}`,
      visible: true,
      orden: index + 1,
    }));
  });

  const renderAt = async (url) => {
    const router = renderLayout(url);
    // Las colecciones del menú llegan con el sitio: su triángulo aparece cuando hay lista.
    await screen.findAllByRole('button', { name: 'Ver colecciones' });
    return router;
  };

  it('recorre el menú en orden hacia la izquierda y vuelve hacia la derecha, una página por gesto', async () => {
    const router = await renderAt('/');

    for (const page of PAGES.slice(1)) {
      swipe(screen.getByRole('main'), 1);
      await endGesture();
      expect(router.state.location.pathname).toBe(page);
      // Como los enlaces del menú: la página nueva sube animada al inicio en vez de abrirse a la altura de la anterior.
      expect(router.state.location.state).toEqual(SMOOTH_SCROLL_STATE);
    }
    for (const page of PAGES.slice(0, -1).reverse()) {
      swipe(screen.getByRole('main'), -1);
      await endGesture();
      expect(router.state.location.pathname).toBe(page);
    }
  });

  it('hacia la derecha retrocede a la pantalla de la que vino, aunque no esté en el menú', async () => {
    const router = await renderAt('/catalogo');
    await act(() => router.navigate(`/colecciones/${secondStyle.slug}`));
    await act(() => router.navigate('/no-existe'));

    swipe(screen.getByRole('main'), -1);
    await endGesture();
    expect(router.state.location.pathname).toBe(`/colecciones/${secondStyle.slug}`);

    swipe(screen.getByRole('main'), -1);
    await endGesture();
    expect(router.state.location.pathname).toBe('/catalogo');
  });

  it('abierta directamente, sin pantalla a la que volver, retrocede a la anterior del menú', async () => {
    const router = await renderAt(`/colecciones/${firstStyle.slug}`);
    swipe(screen.getByRole('main'), -1);
    await endGesture();
    expect(router.state.location.pathname).toBe('/catalogo');
  });

  it('sin página a la que ir el gesto queda para el navegador: al final del menú, al inicio sin historial y fuera del menú', async () => {
    const router = await renderAt(PAGES.at(-1));
    expect(wheel(screen.getByRole('main'), 40)).toBe(true);
    expect(router.state.location.pathname).toBe(PAGES.at(-1));
  });

  it.each([
    ['/', -40],
    ['/no-existe', 40],
    ['/no-existe', -40],
  ])('abierta directamente en %s, el gesto (%i) queda para el navegador', async (url, deltaX) => {
    const router = renderLayout(url);
    await screen.findByRole('main');
    await act(async () => {});
    expect(wheel(screen.getByRole('main'), deltaX)).toBe(true);
    expect(router.state.location.pathname).toBe(url);
  });

  it('el scroll vertical no cambia de página', async () => {
    const router = await renderAt('/');
    expect(wheel(screen.getByRole('main'), 3, 80)).toBe(true);
    expect(router.state.location.pathname).toBe('/');
  });

  it('no cambia de página sobre un carrusel, sobre algo que se desplaza de lado ni con una ventana abierta', async () => {
    const router = await renderAt('/');
    swipe(screen.getByRole('list', { name: 'Carrusel' }), 1);
    await endGesture();
    expect(router.state.location.pathname).toBe('/');

    const sideways = screen.getByRole('main').appendChild(document.createElement('div'));
    sideways.style.overflowX = 'auto';
    Object.defineProperties(sideways, { scrollWidth: { value: 900 }, clientWidth: { value: 300 } });
    expect(wheel(sideways, 40)).toBe(true);
    await endGesture();
    expect(router.state.location.pathname).toBe('/');

    const dialog = screen.getByRole('main').appendChild(document.createElement('div'));
    dialog.setAttribute('aria-modal', 'true');
    expect(wheel(screen.getByRole('main'), 40)).toBe(true);
    expect(router.state.location.pathname).toBe('/');
  });

  it('en la vista en vivo del panel no cambia de página', async () => {
    vi.spyOn(window, 'top', 'get').mockReturnValue({});
    const router = await renderAt('/');
    expect(wheel(screen.getByRole('main'), 40)).toBe(true);
    expect(router.state.location.pathname).toBe('/');
  });
});
