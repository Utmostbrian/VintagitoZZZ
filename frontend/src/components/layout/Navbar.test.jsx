import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { CartProvider } from '@/context/CartContext';
import { SiteProvider, useSite } from '@/context/SiteContext';
import { useCart } from '@/hooks/useCart';
import { PRESENCE_RISE_CLASS } from '@/hooks/usePresence';
import { SMOOTH_SCROLL_STATE } from '@/hooks/useScrollToHash';
import { db } from '@/mocks/db';
import { server } from '@/mocks/server';
import { expectFadesOut, stubExitAnimation } from '@/test/exitAnimation';
import { Navbar } from './Navbar';

// Deja ver cuándo terminó de cargar el contenido del sitio, del que salen las colecciones del desplegable.
function SiteStatus() {
  return <output>{useSite().status}</output>;
}

const renderNavbar = (url, extra = null) => {
  const router = createMemoryRouter(
    [
      {
        path: '*',
        element: (
          <>
            <SiteStatus />
            <Navbar />
            {extra}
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
const cartEntry = (id) => ({ id, addedAt: new Date().toISOString() });

function CartControls() {
  const { add, clear } = useCart();
  return (
    <>
      <button type="button" onClick={() => add('prd-3')}>
        Agregar prd-3
      </button>
      <button type="button" onClick={clear}>
        Quitar todo
      </button>
    </>
  );
}

describe('Navbar', () => {
  it('«Colecciones» lleva a la sección de colecciones del inicio (cambio 7)', () => {
    renderNavbar('/catalogo');
    expect(within(menu()).getByRole('link', { name: 'Colecciones' })).toHaveAttribute('href', '/#colecciones');
  });

  it.each([
    ['Inicio', { pathname: '/', hash: '' }],
    ['Catálogo', { pathname: '/catalogo', hash: '' }],
    // Pedido del 03/12/2026: lleva a «¡Nuestras Redes!» del inicio, no al pie de la página actual.
    ['Redes sociales', { pathname: '/', search: '', hash: '#redes' }],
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

  it('dentro de una colección «Colecciones» se marca como página actual con el triángulo cerrado del wireframe', async () => {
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

  // Pedido del 03/12/2026: la opción de la pantalla actual ya no se subraya; sigue marcada para lectores con aria-current.
  it.each([
    ['/catalogo', 'Catálogo'],
    ['/colecciones/vintage', 'Colecciones'],
  ])('en %s «%s» no lleva subrayado pero sigue marcada como página actual', (url, name) => {
    renderNavbar(url);
    expect(within(menu()).getByRole('link', { name })).toHaveAttribute('aria-current', 'page');
    const underlined = within(menu()).getAllByRole('link').filter((link) => link.className.includes('after:'));
    expect(underlined).toEqual([]);
  });

  // A escala 0,67 el ícono de 55,93 × 51,93 mide unos 37 px reales: tap-area lleva el área táctil a 44 px.
  it('el carrito da 44 px de área táctil sin agrandar ni mover el ícono', () => {
    renderNavbar('/');
    const cart = screen.getByRole('link', { name: /Carrito/ });
    expect(cart).toHaveClass('tap-area');
    expect(cart.firstElementChild).toHaveClass('h-[51.93px]', 'w-[55.93px]');
  });

  // Correcciones del 12/12/2026: el carrito mira a la izquierda y muestra cuántas prendas lleva.
  it('el ícono del carrito mira a la izquierda', () => {
    renderNavbar('/');
    expect(screen.getByRole('img', { name: /^Carrito/ })).toHaveClass('-scale-x-100');
  });

  it('sin prendas el carrito no dibuja número', () => {
    renderNavbar('/');
    const cart = screen.getByRole('link', { name: 'Carrito, 0 prendas' });
    expect(cart.textContent).toBe('');
  });

  it('el número del carrito sigue a las prendas que se agregan y se quitan', async () => {
    localStorage.setItem('vtz-carrito', JSON.stringify([cartEntry('prd-1'), cartEntry('prd-2')]));
    const user = userEvent.setup();
    renderNavbar('/', <CartControls />);
    const cart = screen.getByRole('link', { name: 'Carrito, 2 prendas' });
    expect(cart).toHaveTextContent('2');

    await user.click(screen.getByRole('button', { name: 'Agregar prd-3' }));
    expect(cart).toHaveAccessibleName('Carrito, 3 prendas');
    expect(cart).toHaveTextContent('3');

    await user.click(screen.getByRole('button', { name: 'Quitar todo' }));
    expect(cart).toHaveAccessibleName('Carrito, 0 prendas');
    expect(cart.textContent).toBe('');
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

describe('Navbar móvil (wireframes 01 · Home — MÓVIL)', () => {
  const mobileMenu = () => screen.getByRole('navigation', { name: 'Menú' });
  const openMenu = (user) => user.click(screen.getByRole('button', { name: 'Abrir menú' }));
  const coverCollectionSlugs = () =>
    db.site.colecciones_portada
      .filter((card) => card.visible)
      .sort((a, b) => a.orden - b.orden)
      .map((card) => card.estilo);
  const coverCollectionNames = () => coverCollectionSlugs().map((slug) => db.styles.find((style) => style.slug === slug).nombre);
  const backName = 'Colecciones, volver al menú';

  it('la hamburguesa abre el menú con Inicio, Catálogo, Colecciones, Carrito y Contacto', async () => {
    const user = userEvent.setup();
    renderNavbar('/');
    expect(screen.queryByRole('navigation', { name: 'Menú' })).not.toBeInTheDocument();

    await openMenu(user);

    expect(screen.getByRole('button', { name: 'Cerrar menú' })).toHaveAttribute('aria-expanded', 'true');
    const rows = within(mobileMenu()).getAllByRole('listitem');
    expect(rows.map((row) => row.textContent)).toEqual(['Inicio', 'Catálogo', 'Colecciones', 'Carrito (0)', 'Contacto']);
    expect(within(mobileMenu()).getByRole('link', { name: 'Carrito (0)' })).toHaveAttribute('href', '/carrito');
  });

  // Correcciones del 12/12/2026: bajo lg no hay ícono de carrito y la fila dice cuántas prendas lleva.
  it('la fila «Carrito» muestra entre paréntesis cuántas prendas lleva', async () => {
    localStorage.setItem('vtz-carrito', JSON.stringify([cartEntry('prd-1')]));
    const user = userEvent.setup();
    renderNavbar('/');
    await openMenu(user);
    expect(within(mobileMenu()).getByRole('link', { name: 'Carrito (1)' })).toHaveAttribute('href', '/carrito');
  });

  it.each([
    ['/', 'Inicio'],
    ['/catalogo', 'Catálogo'],
    ['/carrito', 'Carrito (0)'],
  ])('en %s pinta en blanco la fila de «%s», la página actual', async (url, name) => {
    const user = userEvent.setup();
    renderNavbar(url);
    await openMenu(user);
    const current = within(mobileMenu()).getByRole('link', { current: 'page' });
    expect(current).toHaveAccessibleName(name);
    expect(current.closest('li')).toHaveClass('bg-paper', 'text-ink');
  });

  it('dentro de una colección pinta en blanco la fila de «Colecciones»', async () => {
    const user = userEvent.setup();
    renderNavbar(`/colecciones/${coverCollectionSlugs()[0]}`);
    await screen.findByText('success');
    await openMenu(user);
    expect(within(mobileMenu()).getByRole('button', { name: 'Colecciones' }).closest('li')).toHaveClass('bg-paper', 'text-ink');
    expect(within(mobileMenu()).getByRole('link', { name: 'Inicio' }).closest('li')).not.toHaveClass('bg-paper');
  });

  it('Escape cierra el menú y devuelve el foco a la hamburguesa', async () => {
    const user = userEvent.setup();
    renderNavbar('/');
    await openMenu(user);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('navigation', { name: 'Menú' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Abrir menú' })).toHaveFocus();
  });

  // Correcciones 12/12/2026: «Catálogo» lleva directo al catálogo, sin el triángulo que sugiere un submenú.
  it('la fila de «Catálogo» no dibuja triángulo', async () => {
    const user = userEvent.setup();
    renderNavbar('/');
    await openMenu(user);
    expect(within(mobileMenu()).getByRole('link', { name: 'Catálogo' }).children).toHaveLength(0);
  });

  it('elegir una opción navega y cierra el menú', async () => {
    const user = userEvent.setup();
    const router = renderNavbar('/');
    await openMenu(user);

    await user.click(within(mobileMenu()).getByRole('link', { name: 'Catálogo' }));
    expect(router.state.location.pathname).toBe('/catalogo');
    expect(screen.queryByRole('navigation', { name: 'Menú' })).not.toBeInTheDocument();
  });

  it('«Colecciones» abre el submenú con las colecciones de portada y su triángulo vuelve al menú', async () => {
    const user = userEvent.setup();
    renderNavbar('/');
    await screen.findByText('success');
    await openMenu(user);

    await user.click(within(mobileMenu()).getByRole('button', { name: 'Colecciones' }));
    const back = within(mobileMenu()).getByRole('button', { name: backName });
    expect(back).toHaveTextContent('Colecciones');
    const links = within(mobileMenu()).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual(coverCollectionNames());
    expect(links.map((link) => link.getAttribute('href'))).toEqual(coverCollectionSlugs().map((slug) => `/colecciones/${slug}`));

    await user.click(back);
    expect(within(mobileMenu()).getByRole('button', { name: 'Colecciones' })).toHaveFocus();
    // Como el submenú y los desplegables de escritorio, la lista principal entra subiendo al abrir y al volver.
    expect(within(mobileMenu()).getAllByRole('list')[0]).toHaveClass(...PRESENCE_RISE_CLASS.split(' '));
  });

  it('la fila de volver del submenú es una franja recta como en «Hamburguesa Colecciones»', async () => {
    const user = userEvent.setup();
    renderNavbar('/');
    await screen.findByText('success');
    await openMenu(user);

    await user.click(within(mobileMenu()).getByRole('button', { name: 'Colecciones' }));
    expect(within(mobileMenu()).getByRole('button', { name: backName })).toHaveClass('[--radius-button:0px]');
  });

  // WCAG 2.5.3: quien usa control por voz dice lo que ve; el nombre del botón empieza con el texto visible.
  it('el nombre accesible de la fila de volver empieza con su texto visible', async () => {
    const user = userEvent.setup();
    renderNavbar('/');
    await screen.findByText('success');
    await openMenu(user);

    await user.click(within(mobileMenu()).getByRole('button', { name: 'Colecciones' }));
    const back = within(mobileMenu()).getByRole('button', { name: backName });
    expect(back.getAttribute('aria-label').startsWith(back.textContent)).toBe(true);
  });

  it('la lupa abre la barra de búsqueda con el foco en el campo y la X la cierra', async () => {
    const user = userEvent.setup();
    renderNavbar('/');
    const searchForm = screen.getByRole('search');
    expect(searchForm).toHaveClass('max-lg:hidden');

    await user.click(screen.getByRole('button', { name: 'Abrir búsqueda' }));
    expect(searchForm).not.toHaveClass('max-lg:hidden');
    expect(screen.getByRole('searchbox', { name: 'Buscar prendas' })).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Abrir menú' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cerrar búsqueda' }));
    expect(searchForm).toHaveClass('max-lg:hidden');
    expect(screen.getByRole('button', { name: 'Abrir búsqueda' })).toHaveFocus();
  });

  it('buscar navega al catálogo y cierra la barra de búsqueda', async () => {
    const user = userEvent.setup();
    const router = renderNavbar('/');
    await user.click(screen.getByRole('button', { name: 'Abrir búsqueda' }));

    await user.type(screen.getByRole('searchbox', { name: 'Buscar prendas' }), 'jean{Enter}');
    expect(router.state.location).toMatchObject({ pathname: '/catalogo', search: '?q=jean' });
    expect(screen.getByRole('search')).toHaveClass('max-lg:hidden');
    expect(screen.getByRole('button', { name: 'Abrir búsqueda' })).toBeInTheDocument();
  });

  it('abrir la búsqueda cierra el menú', async () => {
    const user = userEvent.setup();
    renderNavbar('/');
    await openMenu(user);

    await user.click(screen.getByRole('button', { name: 'Abrir búsqueda' }));
    expect(screen.queryByRole('navigation', { name: 'Menú' })).not.toBeInTheDocument();
    expect(screen.getByRole('search')).not.toHaveClass('max-lg:hidden');
  });

  it('Escape en el campo cierra la búsqueda y devuelve el foco a la lupa', async () => {
    const user = userEvent.setup();
    renderNavbar('/');
    await user.click(screen.getByRole('button', { name: 'Abrir búsqueda' }));

    await user.keyboard('{Escape}');
    expect(screen.getByRole('search')).toHaveClass('max-lg:hidden');
    expect(screen.getByRole('button', { name: 'Abrir búsqueda' })).toHaveFocus();
  });

  // Bajo lg el lienzo de 892 px dibuja estos controles a unos 20 px reales: tap-area lleva su área táctil a 44 px.
  it('la hamburguesa, la lupa, la X y «Buscar» dan 44 px reales de área táctil', async () => {
    const user = userEvent.setup();
    renderNavbar('/');
    expect(screen.getByRole('button', { name: 'Abrir menú' })).toHaveClass('tap-area');
    expect(screen.getByRole('button', { name: 'Abrir búsqueda' })).toHaveClass('tap-area');

    await user.click(screen.getByRole('button', { name: 'Abrir búsqueda' }));
    expect(screen.getByRole('button', { name: 'Cerrar búsqueda' })).toHaveClass('tap-area');
    expect(screen.getByRole('button', { name: 'Buscar' })).toHaveClass('tap-area');
  });

  // El campo mide 52 px del lienzo, unos 21 px reales a 360: su etiqueta lo envuelve y recibe el toque alrededor sin
  // taparlo, porque su área queda detrás del campo.
  it('el campo de búsqueda da 44 px reales de área táctil sin cambiar su caja', () => {
    renderNavbar('/');
    const searchbox = screen.getByRole('searchbox', { name: 'Buscar prendas' });
    const label = searchbox.closest('label');
    expect(label).toHaveClass('tap-area', 'isolate', 'after:-z-10');
    expect(searchbox).toHaveClass('max-lg:h-[52px]');
  });

  it('la lupa, la lupa del campo y la X son los trazos de los wireframes móviles, no los íconos de escritorio', async () => {
    const user = userEvent.setup();
    renderNavbar('/');
    const viewBoxOf = (element) => element.querySelector('svg')?.getAttribute('viewBox');
    expect(viewBoxOf(screen.getByRole('button', { name: 'Abrir búsqueda' }))).toBe('655.5 24.5 61.09 66.31');

    await user.click(screen.getByRole('button', { name: 'Abrir menú' }));
    // Las X del menú abierto y de la búsqueda son la del PNG de 58 × 58 que pidió el usuario (03/12/2026).
    expect(viewBoxOf(screen.getByRole('button', { name: 'Cerrar menú' }))).toBe('0 0 58 58');
    await user.click(screen.getByRole('button', { name: 'Cerrar menú' }));

    await user.click(screen.getByRole('button', { name: 'Abrir búsqueda' }));
    expect(viewBoxOf(screen.getByRole('button', { name: 'Cerrar búsqueda' }))).toBe('0 0 58 58');
    expect(viewBoxOf(screen.getByRole('button', { name: 'Buscar' }))).toBe('703.5 45.32 41 41.7');
  });

  it('la barra se dibuja en el lienzo de 892 px del wireframe móvil', () => {
    renderNavbar('/');
    expect(screen.getByRole('banner')).toHaveClass('mobile-canvas');
  });

  // El fondo oscuro de la ficha móvil empieza bajo la barra y nunca la tapa (Ventana MÓVIL, 30/11/2026).
  it('la cabecera es el ancla del borde superior del fondo de las ventanas', () => {
    renderNavbar('/');
    expect(screen.getByRole('banner')).toHaveClass('[anchor-name:--site-header]');
  });

  it('bajo lg oculta el menú blanco y el carrito de la barra: el carrito pasa al menú', () => {
    renderNavbar('/');
    expect(menu()).toHaveClass('max-lg:hidden');
    expect(screen.getByRole('link', { name: /Carrito/ })).toHaveClass('max-lg:hidden');
  });
});
