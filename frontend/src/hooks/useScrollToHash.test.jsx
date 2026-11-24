import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, useState } from 'react';
import { createMemoryRouter, Link, Outlet, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SMOOTH_SCROLL_STATE, useScrollToHash } from './useScrollToHash';

function Layout() {
  useScrollToHash();
  return (
    <>
      <Link to="/#colecciones">Colecciones</Link>
      <Link to="/catalogo">Ir al catálogo</Link>
      <Link to="/#colecciones" state={SMOOTH_SCROLL_STATE}>
        Colecciones animado
      </Link>
      <Link to="/nosotros#equipo" state={SMOOTH_SCROLL_STATE}>
        Equipo animado
      </Link>
      <Outlet />
    </>
  );
}

// Como la portada real: se descarga aparte y la sección aparece después de la navegación.
function LateSection() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), 20);
    return () => clearTimeout(timer);
  }, []);
  return ready ? <section id="colecciones">Nuestras Colecciones</section> : <p>Cargando…</p>;
}

const renderAt = (url) => {
  const router = createMemoryRouter(
    [
      {
        element: <Layout />,
        children: [
          { index: true, element: <LateSection /> },
          { path: 'catalogo', element: <p>Catálogo</p> },
          { path: 'nosotros', element: <section id="equipo">Equipo</section> },
        ],
      },
    ],
    { initialEntries: [url] },
  );
  render(<RouterProvider router={router} />);
  return router;
};

describe('useScrollToHash', () => {
  let scrolledTo;
  beforeEach(() => {
    scrolledTo = [];
    Element.prototype.scrollIntoView = vi.fn(function scrollIntoView() {
      scrolledTo.push(this.id);
    });
  });
  afterEach(() => {
    delete Element.prototype.scrollIntoView;
  });

  it('desde otra página, «Colecciones» baja a la sección aunque aparezca después (cambio 7)', async () => {
    renderAt('/catalogo');
    await userEvent.click(screen.getByRole('link', { name: 'Colecciones' }));
    await screen.findByText('Nuestras Colecciones');
    await vi.waitFor(() => expect(scrolledTo).toEqual(['colecciones']));
  });

  it('en la portada, volver a pulsar «Colecciones» vuelve a bajar a la sección', async () => {
    renderAt('/#colecciones');
    await vi.waitFor(() => expect(scrolledTo).toEqual(['colecciones']));
    await userEvent.click(screen.getByRole('link', { name: 'Colecciones' }));
    await vi.waitFor(() => expect(scrolledTo).toEqual(['colecciones', 'colecciones']));
  });

  it('un enlace sin estado de navegación no anima ni sube la página (barra superior)', async () => {
    window.scrollTo = vi.fn();
    renderAt('/#colecciones');
    await vi.waitFor(() => expect(scrolledTo).toEqual(['colecciones']));
    await userEvent.click(screen.getByRole('link', { name: 'Ir al catálogo' }));
    expect(screen.getByText('Catálogo')).toBeInTheDocument();
    expect(window.scrollTo).not.toHaveBeenCalled();
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalledWith(expect.objectContaining({ behavior: 'smooth' }));
    delete window.scrollTo;
  });

  describe('mientras carga lo que hay encima de la sección', () => {
    let resizeCallbacks;
    const growPage = () => resizeCallbacks.forEach((callback) => callback());
    beforeEach(() => {
      resizeCallbacks = [];
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(callback) {
            this.callback = callback;
          }
          observe() {
            resizeCallbacks.push(this.callback);
          }
          disconnect() {
            resizeCallbacks = resizeCallbacks.filter((callback) => callback !== this.callback);
          }
        },
      );
    });
    afterEach(() => vi.unstubAllGlobals());

    const arriveFrom = async (url, linkName, sectionId) => {
      const router = renderAt(url);
      await userEvent.click(screen.getByRole('link', { name: linkName }));
      await vi.waitFor(() => expect(scrolledTo).toEqual([sectionId]));
      return router;
    };

    it.each([
      ['la sección aparece después de la navegación', 'Colecciones animado', 'colecciones'],
      ['la sección ya está al navegar', 'Equipo animado', 'equipo'],
    ])('al llegar desde otra página la sigue cada vez que la página crece (%s)', async (_, linkName, sectionId) => {
      await arriveFrom('/catalogo', linkName, sectionId);
      growPage();
      expect(scrolledTo).toEqual([sectionId, sectionId]);
    });

    it.each([
      ['wheel', () => new WheelEvent('wheel')],
      ['touchstart', () => new Event('touchstart')],
      ['keydown', () => new KeyboardEvent('keydown', { key: 'ArrowDown' })],
      ['pointerdown', () => new Event('pointerdown')],
    ])('deja de seguirla en cuanto la persona toma el control (%s)', async (_, createEvent) => {
      await arriveFrom('/catalogo', 'Colecciones animado', 'colecciones');
      window.dispatchEvent(createEvent());
      growPage();
      expect(scrolledTo).toEqual(['colecciones']);
    });

    it.each([
      ['la sección apareció después', 'Colecciones animado', 'colecciones'],
      ['la sección ya estaba', 'Equipo animado', 'equipo'],
    ])('deja de seguirla al navegar sin ningún gesto, con Atrás del navegador (%s)', async (_, linkName, sectionId) => {
      const router = await arriveFrom('/catalogo', linkName, sectionId);
      await act(() => router.navigate(-1));
      expect(screen.getByText('Catálogo')).toBeInTheDocument();
      growPage();
      expect(scrolledTo).toEqual([sectionId]);
    });

    it('en la misma página no la sigue: lo de encima ya cargó, y en el catálogo encadenaría el scroll infinito', async () => {
      await arriveFrom('/nosotros', 'Equipo animado', 'equipo');
      growPage();
      expect(scrolledTo).toEqual(['equipo']);
    });

    it('una navegación sin animación (barra superior, Atrás) no la sigue', async () => {
      await arriveFrom('/catalogo', 'Colecciones', 'colecciones');
      growPage();
      expect(scrolledTo).toEqual(['colecciones']);
    });
  });

  it('un fragmento mal codificado no rompe la página', () => {
    renderAt('/catalogo#%E0');
    expect(screen.getByText('Catálogo')).toBeInTheDocument();
  });
});
