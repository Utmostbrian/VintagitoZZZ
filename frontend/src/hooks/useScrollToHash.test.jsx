import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, useState } from 'react';
import { createMemoryRouter, Link, Outlet, RouterProvider } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useScrollToHash } from './useScrollToHash';

function Layout() {
  useScrollToHash();
  return (
    <>
      <Link to="/#colecciones">Colecciones</Link>
      <Link to="/catalogo">Ir al catálogo</Link>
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

const renderAt = (url) =>
  render(
    <RouterProvider
      router={createMemoryRouter(
        [{ element: <Layout />, children: [{ index: true, element: <LateSection /> }, { path: 'catalogo', element: <p>Catálogo</p> }] }],
        { initialEntries: [url] },
      )}
    />,
  );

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

    it('vuelve a alinear la sección cada vez que la página crece', async () => {
      renderAt('/#colecciones');
      await vi.waitFor(() => expect(scrolledTo).toEqual(['colecciones']));
      growPage();
      expect(scrolledTo).toEqual(['colecciones', 'colecciones']);
    });

    it('deja de seguirla en cuanto la persona desplaza la página por su cuenta', async () => {
      renderAt('/#colecciones');
      await vi.waitFor(() => expect(scrolledTo).toEqual(['colecciones']));
      window.dispatchEvent(new WheelEvent('wheel'));
      growPage();
      expect(scrolledTo).toEqual(['colecciones']);
    });

    it('deja de seguirla al navegar a otra página', async () => {
      renderAt('/#colecciones');
      await vi.waitFor(() => expect(scrolledTo).toEqual(['colecciones']));
      await userEvent.click(screen.getByRole('link', { name: 'Ir al catálogo' }));
      growPage();
      expect(scrolledTo).toEqual(['colecciones']);
    });
  });

  it('un fragmento mal codificado no rompe la página', () => {
    renderAt('/catalogo#%E0');
    expect(screen.getByText('Catálogo')).toBeInTheDocument();
  });
});
