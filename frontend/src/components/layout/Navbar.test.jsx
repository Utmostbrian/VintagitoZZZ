import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { CartProvider } from '@/context/CartContext';
import { SiteProvider } from '@/context/SiteContext';
import { Navbar } from './Navbar';

const renderNavbar = (url) => {
  const router = createMemoryRouter([{ path: '*', element: <Navbar /> }], { initialEntries: [url] });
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

  // Cambio 7: el wireframe Colección dibuja el triángulo cerrado y nunca la lista abierta.
  it.each(['/catalogo', '/colecciones/vintage'])('en %s no hay desplegable de colecciones', async (url) => {
    renderNavbar(url);
    const link = within(menu()).getByRole('link', { name: 'Colecciones' });
    expect(link).toHaveAttribute('href', '/#colecciones');
    expect(within(menu()).queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Colecciones' })).not.toBeInTheDocument();
  });

  it('dentro de una colección «Colecciones» va subrayado con el triángulo del wireframe', () => {
    renderNavbar('/colecciones/vintage');
    const link = within(menu()).getByRole('link', { name: 'Colecciones' });
    expect(link).toHaveAttribute('aria-current', 'page');
    expect(link.querySelector('[style*="triangle-down"]')).not.toBeNull();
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
