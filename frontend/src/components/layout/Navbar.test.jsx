import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { CartProvider } from '@/context/CartContext';
import { SiteProvider, useSite } from '@/context/SiteContext';
import { SMOOTH_SCROLL_STATE } from '@/hooks/useScrollToHash';
import { db } from '@/mocks/db';
import { server } from '@/mocks/server';
import { expectFadesOut, stubExitAnimation } from '@/test/exitAnimation';
import { Navbar } from './Navbar';

// Deja ver cuándo terminó de cargar el contenido del sitio, del que salen las colecciones del desplegable.
function SiteStatus() {
  return <output>{useSite().status}</output>;
}

const renderNavbar = (url) => {
  const router = createMemoryRouter(
    [
      {
        path: '*',
        element: (
          <>
            <SiteStatus />
            <Navbar />
          </>
        ),
      },
    ],
    { initialEntries: [url] },
  );
  render(
    <CartProvider>
      <SiteProvider>
        <RouterProvider router={router} />
      </SiteProvider>
    </CartProvider>,
  );
  return router;
};
const menu = () => screen.getByRole('navigation', { name: 'Principal' });

describe('Navbar', () => {
  it('«Colecciones» lleva a la sección de colecciones del inicio (cambio 7)', () => {
    renderNavbar('/catalogo');
    expect(within(menu()).getByRole('link', { name: 'Colecciones' })).toHaveAttribute('href', '/#colecciones');
  });

  it.each([
    ['Inicio', { pathname: '/', hash: '' }],
    ['Catálogo', { pathname: '/catalogo', hash: '' }],
    ['Redes sociales', { pathname: '/catalogo', search: '?tipo=jeans', hash: '#contacto' }],
  ])('«%s» navega con desplazamiento animado, como el pie', async (name, destination) => {
    const router = renderNavbar('/catalogo?tipo=jeans');
    await userEvent.click(within(menu()).getByRole('link', { name }));
    expect(router.state.location).toMatchObject({ ...destination, state: SMOOTH_SCROLL_STATE });
  });

  it('en el catálogo «Colecciones» también abre la lista sin ir a la sección (pedido del 26/11/2026)', async () => {
    const user = userEvent.setup();
    const router = renderNavbar('/catalogo');
    await within(menu()).findByRole('button', { name: 'Ver colecciones' });
    await user.click(within(menu()).getByRole('link', { name: 'Colecciones' }));
    const list = await within(menu()).findByRole('list', { name: 'Colecciones' });
    // Hot feature (26/11/2026): el desplegable entra subiendo, como los demás menús.
    expect(list).toHaveClass('starting:translate-y-2', 'starting:opacity-0');
    expect(router.state.location.pathname).toBe('/catalogo');
  });

  it('dentro de una colección «Colecciones» va subrayado con el triángulo cerrado del wireframe', async () => {
    renderNavbar('/colecciones/vintage');
    const link = within(menu()).getByRole('link', { name: 'Colecciones' });
    expect(link).toHaveAttribute('aria-current', 'page');
    expect(link).toHaveAttribute('href', '/#colecciones');
    const toggle = await within(menu()).findByRole('button', { name: 'Ver colecciones' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle.querySelector('[style*="triangle-down"]')).not.toHaveClass('rotate-180');
    expect(screen.queryByRole('list', { name: 'Colecciones' })).not.toBeInTheDocument();
  });

  describe('desplegable de colecciones (wireframe Colección Old Money)', () => {
    const coverCollections = () =>
      db.site.colecciones_portada
        .filter((card) => card.visible)
        .sort((a, b) => a.orden - b.orden)
        .map((card) => db.styles.find((style) => style.slug === card.estilo));

    const openDropdown = async (user) => {
      await user.click(await within(menu()).findByRole('button', { name: 'Ver colecciones' }));
      return within(menu()).findByRole('list', { name: 'Colecciones' });
    };

    it('mientras carga el contenido del sitio no dibuja el triángulo: no tendría colecciones que abrir', async () => {
      renderNavbar('/colecciones/vintage');
      expect(within(menu()).queryByRole('button', { name: 'Ver colecciones' })).not.toBeInTheDocument();
      expect(await within(menu()).findByRole('button', { name: 'Ver colecciones' })).toHaveAttribute('aria-expanded', 'false');
    });

    it.each([
      ['si la carga del contenido del sitio falla', 'error', () => server.use(http.get('*/api/sitio', () => HttpResponse.json({}, { status: 503 })))],
      ['sin colecciones de portada', 'success', () => (db.site.colecciones_portada = [])],
    ])('%s no dibuja el triángulo ni abre una lista vacía', async (_, siteStatus, arrange) => {
      arrange();
      renderNavbar('/colecciones/vintage');
      await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(siteStatus));

      expect(within(menu()).getByRole('link', { name: 'Colecciones' })).toHaveAttribute('aria-current', 'page');
      expect(within(menu()).queryByRole('button', { name: 'Ver colecciones' })).not.toBeInTheDocument();
      expect(screen.queryByRole('list', { name: 'Colecciones' })).not.toBeInTheDocument();
    });

    it('sin colecciones de portada, «Colecciones» lleva a la sección con desplazamiento animado (cambio 37)', async () => {
      db.site.colecciones_portada = [];
      const user = userEvent.setup();
      const router = renderNavbar('/catalogo');
      await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('success'));
      await user.click(within(menu()).getByRole('link', { name: 'Colecciones' }));
      expect(router.state.location).toMatchObject({ pathname: '/', hash: '#colecciones', state: SMOOTH_SCROLL_STATE });
    });

    it('en el inicio también abre la lista, sin subrayar «Colecciones» (pedido del responsable, cambio 37)', async () => {
      const user = userEvent.setup();
      renderNavbar('/');
      const list = await openDropdown(user);

      const link = within(menu()).getByRole('link', { name: 'Colecciones' });
      expect(link).not.toHaveAttribute('aria-current');
      expect(link.className).not.toMatch(/after:/);
      expect(within(list).getAllByRole('link').map((item) => item.textContent)).toEqual(
        coverCollections().map((style) => style.nombre),
      );
    });

    // Pedido del responsable (26/11/2026): con lista que mostrar, «Colecciones» la despliega en vez de ir a la sección.
    it('en el inicio, tocar «Colecciones» abre y cierra la lista sin ir a la sección', async () => {
      const user = userEvent.setup();
      const router = renderNavbar('/');
      await within(menu()).findByRole('button', { name: 'Ver colecciones' });
      const link = within(menu()).getByRole('link', { name: 'Colecciones' });

      await user.click(link);
      expect(await within(menu()).findByRole('list', { name: 'Colecciones' })).toBeInTheDocument();
      expect(link).toHaveAttribute('aria-expanded', 'true');
      expect(router.state.location.hash).toBe('');

      await user.click(link);
      expect(screen.queryByRole('list', { name: 'Colecciones' })).not.toBeInTheDocument();
      expect(link).toHaveAttribute('aria-expanded', 'false');
    });


    it('el triángulo abierto apunta hacia arriba y lista las colecciones de «Nuestras Colecciones»', async () => {
      const user = userEvent.setup();
      renderNavbar('/colecciones/vintage');
      const list = await openDropdown(user);

      const toggle = within(menu()).getByRole('button', { name: 'Ver colecciones' });
      expect(toggle).toHaveAttribute('aria-expanded', 'true');
      expect(toggle.querySelector('[style*="triangle-down"]')).toHaveClass('rotate-180');
      const links = within(list).getAllByRole('link');
      expect(links.map((link) => link.textContent)).toEqual(coverCollections().map((style) => style.nombre));
      expect(links.map((link) => link.getAttribute('href'))).toEqual(
        coverCollections().map((style) => `/colecciones/${style.slug}`),
      );
    });

    it('Escape cierra el desplegable y devuelve el foco al triángulo', async () => {
      const user = userEvent.setup();
      renderNavbar('/colecciones/vintage');
      await openDropdown(user);

      await user.keyboard('{Escape}');
      expect(screen.queryByRole('list', { name: 'Colecciones' })).not.toBeInTheDocument();
      expect(within(menu()).getByRole('button', { name: 'Ver colecciones' })).toHaveFocus();
    });

    it('al cerrar, la lista se desvanece y el triángulo gira y baja sin cambiar su caja', async () => {
      const exit = stubExitAnimation();
      const user = userEvent.setup();
      renderNavbar('/colecciones/vintage');
      const list = await openDropdown(user);
      const toggle = within(menu()).getByRole('button', { name: 'Ver colecciones' });
      expect(toggle).toHaveClass('lg:top-[15.25px]', 'lg:-translate-y-[5.25px]', 'transition-transform');
      expect(toggle.querySelector('[style*="triangle-down"]')).toHaveClass('transition-transform');

      await user.keyboard('{Escape}');
      expect(toggle).not.toHaveClass('lg:-translate-y-[5.25px]');
      await expectFadesOut(list, exit);
    });

    it('elegir una colección la abre y cierra el desplegable', async () => {
      const user = userEvent.setup();
      const router = renderNavbar('/colecciones/vintage');
      const list = await openDropdown(user);
      const [target] = coverCollections();

      await user.click(within(list).getByRole('link', { name: target.nombre }));
      expect(router.state.location.pathname).toBe(`/colecciones/${target.slug}`);
      expect(screen.queryByRole('list', { name: 'Colecciones' })).not.toBeInTheDocument();
    });

    it('se cierra al hacer clic fuera del menú', async () => {
      const user = userEvent.setup();
      renderNavbar('/colecciones/vintage');
      await openDropdown(user);

      await user.click(screen.getByRole('search'));
      expect(screen.queryByRole('list', { name: 'Colecciones' })).not.toBeInTheDocument();
    });

    it('se cierra cuando el foco sale del menú sin tocar la pantalla', async () => {
      const user = userEvent.setup();
      renderNavbar('/colecciones/vintage');
      await openDropdown(user);

      act(() => screen.getByRole('searchbox', { name: 'Buscar prendas' }).focus());
      expect(screen.queryByRole('list', { name: 'Colecciones' })).not.toBeInTheDocument();
    });

    it('queda cerrado al volver a la colección, por enlace o con atrás y adelante', async () => {
      const user = userEvent.setup();
      const [collection] = coverCollections();
      const router = renderNavbar(`/colecciones/${collection.slug}`);
      await openDropdown(user);

      await act(() => router.navigate('/'));
      await act(() => router.navigate(`/colecciones/${collection.slug}`));
      expect(screen.queryByRole('list', { name: 'Colecciones' })).not.toBeInTheDocument();

      await openDropdown(user);
      await act(() => router.navigate('/'));
      await act(() => router.navigate(-1));
      expect(router.state.location.pathname).toBe(`/colecciones/${collection.slug}`);
      expect(screen.queryByRole('list', { name: 'Colecciones' })).not.toBeInTheDocument();

      await act(() => router.navigate(1));
      await act(() => router.navigate(-1));
      expect(screen.queryByRole('list', { name: 'Colecciones' })).not.toBeInTheDocument();
    });

    // jsdom no calcula cajas (la medida de 320 a 1440 px va en el PR): bajo lg la opción no posiciona la lista,
    // que se centra en el menú a todo el ancho; desde lg cuelga de la opción en la x del wireframe.
    it('bajo lg centra la lista en el menú para que no se salga de la pantalla', async () => {
      const user = userEvent.setup();
      renderNavbar('/colecciones/vintage');
      const list = await openDropdown(user);
      const item = list.parentElement;

      expect(item).not.toHaveClass('relative');
      expect(item).toHaveClass('lg:absolute');
      expect(item.parentElement).toHaveClass('relative');
      expect(item.parentElement).not.toHaveClass('mx-auto');
      expect(list).toHaveClass('absolute', 'left-1/2', '-translate-x-1/2', 'lg:-left-[3.77px]', 'lg:translate-x-0');
    });

    // Desde lg el translate de la opción crea un contexto de apilamiento que encierra el z-index de la lista; sin
    // z-index propio la opción se pinta debajo del banner de la colección, que viene después en el DOM.
    it('desde lg la opción se apila sobre el banner de la colección para que la lista se vea y se pueda pulsar', async () => {
      const user = userEvent.setup();
      renderNavbar('/colecciones/vintage');
      const list = await openDropdown(user);

      expect(list.parentElement).toHaveClass('lg:wf-cx-890.25', 'lg:z-40');
    });

    // A 360 × 640 el aviso de cookies (z-30, fijo al pie) empieza a 185 px y tapaba las filas de la lista.
    it('la lista se apila sobre el aviso de cookies', async () => {
      const user = userEvent.setup();
      renderNavbar('/colecciones/vintage');
      const list = await openDropdown(user);

      expect(list).toHaveClass('z-40');
    });
  });

  // En Tailwind 4 una clase after: crea el pseudo-elemento aunque no sea la opción activa, y en 360 px
  // el subrayado de 186,5 px ensanchaba «Colecciones» hasta romper el menú en tres filas.
  it('solo la opción activa lleva las clases del subrayado', () => {
    renderNavbar('/catalogo');
    const links = within(menu()).getAllByRole('link');
    const underlined = links.filter((link) => link.className.includes('after:'));
    expect(underlined.map((link) => link.textContent)).toEqual(['Catálogo']);
  });

  // jsdom no calcula cajas: bajo lg el ícono mide 41×38 y el pseudo-elemento lo desborda 3 px por lado (47×44).
  it('el carrito da 44 px de área táctil sin agrandar ni mover el ícono', () => {
    renderNavbar('/');
    const cart = screen.getByRole('link', { name: /Carrito/ });
    expect(cart).toHaveClass('relative', 'before:absolute', 'before:-inset-[3px]', "before:content-['']");
    expect(cart.firstElementChild).toHaveClass('h-[38px]', 'w-[41px]');
  });

  it('el carrito no dibuja el número de prendas: el wireframe solo tiene el ícono', () => {
    localStorage.setItem('vtz-carrito', JSON.stringify([{ id: 'prd-1', addedAt: new Date().toISOString() }]));
    renderNavbar('/');
    const cart = screen.getByRole('link', { name: 'Carrito, 1 prendas' });
    expect(cart.textContent).toBe('');
    expect(cart.children).toHaveLength(1);
    localStorage.clear();
  });

  it('desde lg el buscador crece con la barra entre el logo y el carrito, en la proporción del wireframe', () => {
    renderNavbar('/');
    // 483 px a la izquierda y 699 de ancho sobre 1440, como el logo, el menú y el carrito que también se reparten en
    // fracciones del ancho.
    expect(screen.getByRole('search')).toHaveClass('lg:wf-x-483', 'lg:wf-w-699');
    expect(screen.getByRole('search')).not.toHaveClass('lg:w-[699px]');
  });

  it('busca prendas en el catálogo desde la barra superior (RF-03)', async () => {
    const user = userEvent.setup();
    const router = renderNavbar('/');
    await user.type(screen.getByRole('searchbox', { name: 'Buscar prendas' }), 'nike{Enter}');
    expect(router.state.location.pathname).toBe('/catalogo');
    expect(router.state.location.search).toBe('?q=nike');
  });

  it('el buscador muestra la búsqueda que filtra el catálogo y la sigue cuando cambia la URL (RF-03)', async () => {
    const router = renderNavbar('/catalogo?q=zzzz&tipo=camisetas');
    const searchbox = screen.getByRole('searchbox', { name: 'Buscar prendas' });
    expect(searchbox).toHaveValue('zzzz');
    await act(() => router.navigate('/catalogo?tipo=camisetas'));
    expect(searchbox).toHaveValue('');
  });

  it('borrar el texto del buscador y enviar quita la búsqueda del catálogo (RF-03)', async () => {
    const user = userEvent.setup();
    const router = renderNavbar('/catalogo?q=zzzz');
    await user.clear(screen.getByRole('searchbox', { name: 'Buscar prendas' }));
    await user.keyboard('{Enter}');
    expect(router.state.location.search).toBe('');
  });

  it('fuera del catálogo el buscador no toma el ?q de la URL: ahí no filtra nada', () => {
    renderNavbar('/colecciones/vintage?q=zzzz');
    expect(screen.getByRole('searchbox', { name: 'Buscar prendas' })).toHaveValue('');
  });
});
