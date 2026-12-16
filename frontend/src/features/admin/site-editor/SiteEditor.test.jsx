import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, Link, Outlet, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { delay, http } from 'msw';
import { env } from '@/lib/env';
import { db } from '@/mocks/db';
import { errorResponse } from '@/mocks/http';
import { server } from '@/mocks/server';
import { expectFadesOut, stubExitAnimation } from '@/test/exitAnimation';
import { expectWireframePlacement } from '@/test/wireframeDialog';
import SiteEditor from './SiteEditor';

const API = 'http://localhost';
const MEGABYTE = 1024 * 1024;

const login = () =>
  fetch(`${API}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@vintagitozzz.test', password: env.mockAdminPassword }),
  });

const publicSite = () => fetch(`${API}/api/sitio`).then((response) => response.json());
const featuredIds = () =>
  fetch(`${API}/api/productos/destacados`)
    .then((response) => response.json())
    .then((items) => items.map((item) => item._id));

function Shell() {
  return (
    <>
      <Link to="/admin/inventario">Ir a inventario</Link>
      <Outlet />
    </>
  );
}

function renderEditor() {
  const router = createMemoryRouter(
    [
      {
        element: <Shell />,
        children: [
          { path: '/admin/mi-pagina', element: <SiteEditor /> },
          { path: '/admin/inventario', element: <h1>Inventario</h1> },
        ],
      },
    ],
    { initialEntries: ['/admin/mi-pagina'] },
  );
  render(<RouterProvider router={router} />);
  return { user: userEvent.setup(), router };
}

const brandsList = () => screen.getByRole('list', { name: 'Marcas del carrusel' });
const brandNames = () => within(brandsList()).getAllByRole('img').map((image) => image.getAttribute('alt'));
const saveButton = () => screen.getByRole('button', { name: 'Guardar cambios' });
const imageFile = (bytes = 10, name = 'tarjeta.webp') => new File([new Uint8Array(bytes)], name, { type: 'image/webp' });
// Con una tarjeta por estilo activo no queda colección libre que elegir: estas pruebas quitan la de Old Money para tener una.
const freeOldMoneyCollection = () => {
  db.site.colecciones_portada = db.site.colecciones_portada.filter((card) => card.estilo !== 'old-money');
};
const coverNames = () => within(screen.getByRole('list', { name: 'Colecciones de portada' })).getAllByRole('listitem').map((item) => item.querySelector('p').textContent);

describe('Mi página (P-14, RF-06 y RF-26)', () => {
  beforeEach(async () => {
    await login();
  });

  it('muestra el carrusel de marcas, los destacados y las colecciones de portada', async () => {
    renderEditor();
    expect(await screen.findByRole('heading', { level: 1, name: 'Mi página' })).toBeInTheDocument();
    expect(await screen.findByRole('img', { name: 'Carhartt' })).toBeInTheDocument();
    const featured = screen.getByRole('list', { name: 'Productos destacados' });
    expect(within(featured).getByText('Polera Star Trek negra')).toBeInTheDocument();
    const covers = screen.getByRole('list', { name: 'Colecciones de portada' });
    expect(within(covers).getByText('Streetwear')).toBeInTheDocument();
    expect(within(covers).getByText('Old Money')).toBeInTheDocument();
    // Cambio 50: Y2K está inactivo y no tiene tarjeta en la portada.
    expect(within(covers).queryByText('Y2K')).not.toBeInTheDocument();
  });

  it('reordena las marcas con el teclado y Guardar cambios lo refleja en el sitio público', async () => {
    const { user } = renderEditor();
    await screen.findByRole('img', { name: 'Carhartt' });
    within(brandsList()).getByRole('button', { name: /Carhartt/ }).focus();
    await user.keyboard('{ArrowRight}');
    expect(brandNames().slice(0, 2)).toEqual(['Starter', 'Carhartt']);
    expect(screen.getByText(/Carhartt movida a la posición 2/)).toBeInTheDocument();

    await user.click(saveButton());
    await waitFor(async () => expect((await publicSite()).marcas.slice(0, 2).map((brand) => brand.nombre)).toEqual(['Starter', 'Carhartt']));
  });

  it('reordena las marcas arrastrando', async () => {
    renderEditor();
    await screen.findByRole('img', { name: 'Carhartt' });
    const [first, , third] = within(brandsList()).getAllByRole('listitem');
    fireEvent.dragStart(first);
    fireEvent.dragOver(third);
    fireEvent.drop(third);
    expect(brandNames().slice(0, 3)).toEqual(['Starter', 'Dickies', 'Carhartt']);
  });

  it('las flechas del carrusel desplazan la fila un ancho visible hacia cada lado', async () => {
    const { user } = renderEditor();
    await screen.findByRole('img', { name: 'Carhartt' });
    const scrollBy = vi.fn();
    Object.assign(brandsList(), { scrollBy });
    Object.defineProperty(brandsList(), 'clientWidth', { value: 600 });

    await user.click(screen.getByRole('button', { name: 'Ver marcas siguientes' }));
    await user.click(screen.getByRole('button', { name: 'Ver marcas anteriores' }));
    expect(scrollBy.mock.calls).toEqual([[{ left: 600, behavior: 'smooth' }], [{ left: -600, behavior: 'smooth' }]]);
  });

  it('añade una marca desde el recuadro Subir imagen, pide su nombre y la guarda', async () => {
    const { user } = renderEditor();
    await screen.findByRole('img', { name: 'Carhartt' });
    await user.upload(within(brandsList()).getByLabelText('Subir imagen'), imageFile(10, 'levis.webp'));
    await user.click(saveButton());
    expect(screen.getByRole('alert')).toHaveTextContent('Escribe el nombre de la marca nueva.');

    await user.type(within(brandsList()).getByLabelText('Nombre de la marca'), 'Levis');
    await user.click(saveButton());
    await waitFor(async () => {
      const levis = (await publicSite()).marcas.at(-1);
      expect(levis).toEqual(expect.objectContaining({ nombre: 'Levis', imagen: expect.stringMatching(/^site\/marca-levis-/) }));
    });
  });

  it('no acepta una marca nueva con el nombre de otra, sin importar mayúsculas ni espacios', async () => {
    const { user } = renderEditor();
    await screen.findByRole('img', { name: 'Carhartt' });
    const brandCount = (await publicSite()).marcas.length;
    await user.upload(within(brandsList()).getByLabelText('Subir imagen'), imageFile(10, 'tnf.webp'));
    await user.type(within(brandsList()).getByLabelText('Nombre de la marca'), '  the   north FACE ');
    await user.click(saveButton());

    expect(screen.getByRole('alert')).toHaveTextContent('Ya hay una marca con ese nombre.');
    expect((await publicSite()).marcas).toHaveLength(brandCount);
  });

  it('+ Añadir marca abre el mismo selector de imagen que el recuadro Subir imagen', async () => {
    renderEditor();
    await screen.findByRole('img', { name: 'Carhartt' });
    const input = within(brandsList()).getByLabelText('Subir imagen');
    let opened = false;
    input.addEventListener('click', (event) => {
      opened = true;
      event.preventDefault();
    });
    fireEvent.click(screen.getByRole('button', { name: '+ Añadir marca' }));
    expect(opened).toBe(true);
  });

  it('cambia el logo de una marca existente y lo guarda', async () => {
    const { user } = renderEditor();
    await screen.findByRole('img', { name: 'Carhartt' });
    await user.upload(screen.getByLabelText('Cambiar imagen de Carhartt'), imageFile(10, 'carhartt.webp'));
    await user.click(saveButton());
    await waitFor(async () => expect((await publicSite()).marcas[0].imagen).toMatch(/^site\/marca-carhartt-/));
  });

  it('reemplaza un destacado buscando por SKU en el selector', async () => {
    const { user } = renderEditor();
    const featured = await screen.findByRole('list', { name: 'Productos destacados' });
    const starTrek = within(featured).getByText('Polera Star Trek negra').closest('li');
    await user.click(within(starTrek).getByRole('button', { name: 'Editar' }));

    const dialog = screen.getByRole('dialog', { name: 'Seleccionar producto destacado' });
    await user.type(within(dialog).getByRole('searchbox', { name: 'Buscar por nombre o SKU' }), 'vtz-0002');
    expect(await within(dialog).findByText('Mostrando 1–1 de 1 productos')).toBeInTheDocument();
    const row = within(dialog).getByRole('row', { name: /VTZ-0002/ });
    const product = db.products.find((item) => item.sku === 'VTZ-0002');
    expect(await within(row).findByText('Soleras')).toBeInTheDocument();
    expect(within(row).getByText(db.collections.find((item) => item._id === product.coleccion_id).nombre)).toBeInTheDocument();
    await user.click(within(row).getByRole('button', { name: 'Seleccionar' }));

    expect(within(featured).getByText('Solera Adidas NFL')).toBeInTheDocument();
    await user.click(saveButton());
    await waitFor(async () => expect((await featuredIds())[0]).toBe('prd-vtz-0002'));
  });

  it('las tarjetas de destacados dicen «Editar · Mostrar» como el SVG de 02 Mi página _ Inicio', async () => {
    renderEditor();
    const featured = await screen.findByRole('list', { name: 'Productos destacados' });
    const filled = within(featured).getAllByRole('img').length;
    expect(within(featured).getAllByRole('button', { name: 'Mostrar' })).toHaveLength(filled);
    expect(within(featured).queryByRole('button', { name: 'Quitar' })).toBeNull();
  });

  it('Mostrar deja el espacio libre y su Editar abre el selector', async () => {
    const { user } = renderEditor();
    const featured = await screen.findByRole('list', { name: 'Productos destacados' });
    const slots = within(featured).getAllByRole('listitem').length;
    await user.click(within(featured).getAllByRole('button', { name: 'Mostrar' })[0]);
    expect(within(featured).getAllByRole('listitem')).toHaveLength(slots);
    await user.click(within(featured).getByRole('button', { name: /^Editar espacio libre/ }));
    expect(screen.getByRole('dialog', { name: 'Seleccionar producto destacado' })).toBeInTheDocument();
  });

  it('el selector pagina con números y marca los productos ya destacados', async () => {
    const { user } = renderEditor();
    const featured = await screen.findByRole('list', { name: 'Productos destacados' });
    await user.click(within(featured).getAllByRole('button', { name: 'Editar' })[0]);
    const dialog = screen.getByRole('dialog', { name: 'Seleccionar producto destacado' });
    expect(await within(dialog).findByText(/^Mostrando 1–6 de \d+ productos$/)).toBeInTheDocument();
    const pages = within(dialog).getByRole('navigation', { name: 'Páginas de productos' });
    expect(within(pages).queryByRole('button', { name: /Siguiente/ })).not.toBeInTheDocument();
    expect(within(pages).getByText('1')).toHaveAttribute('aria-current', 'page');

    await user.click(within(pages).getByRole('button', { name: '3' }));
    expect(await within(dialog).findByText(/^Mostrando 13–18 de \d+ productos$/)).toBeInTheDocument();
    await user.click(within(pages).getByRole('button', { name: '‹ Anterior' }));
    expect(await within(dialog).findByText(/^Mostrando 7–12 de \d+ productos$/)).toBeInTheDocument();

    await user.click(within(pages).getByRole('button', { name: '1' }));
    expect(await within(dialog).findByText(/^Mostrando 1–6 de \d+ productos$/)).toBeInTheDocument();
    await user.type(within(dialog).getByRole('searchbox', { name: 'Buscar por nombre o SKU' }), 'vtz-0018');
    const row = await within(dialog).findByRole('row', { name: /Sudadera Polo Ralph Lauren azul/ });
    expect(within(row).getByRole('button', { name: 'Seleccionar' })).toBeDisabled();
  });

  it('el selector carga con una sola línea de texto', async () => {
    const { user } = renderEditor();
    const featured = await screen.findByRole('list', { name: 'Productos destacados' });
    server.use(http.get(`${API}/api/productos`, () => delay('infinite')));
    await user.click(within(featured).getAllByRole('button', { name: 'Editar' })[0]);
    const dialog = screen.getByRole('dialog', { name: 'Seleccionar producto destacado' });
    expect(within(dialog).getByText('Cargando productos…')).toBeInTheDocument();
  });

  it('pide texto alternativo al cambiar la imagen de una colección y luego la guarda', async () => {
    const { user } = renderEditor();
    const covers = await screen.findByRole('list', { name: 'Colecciones de portada' });
    const vintage = within(covers).getByText('Vintage').closest('li');
    await user.click(within(vintage).getByRole('button', { name: 'Editar' }));

    const dialog = screen.getByRole('dialog', { name: 'Editar presentación de la colección' });
    await user.upload(within(dialog).getByLabelText('Subir imagen'), imageFile());
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));
    expect(within(dialog).getByText('Escribe el texto alternativo de la imagen.')).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText('Texto alternativo'), 'Polera vintage teñida');
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));
    await user.click(saveButton());

    await waitFor(async () => {
      const card = (await publicSite()).colecciones_portada.find((item) => item.estilo === 'vintage');
      expect(card.cloudinary_public_id).toMatch(/^site\/coleccion-vintage-/);
    });
  });

  it('la lista «Elegir colección» se cierra con un desvanecido y el diálogo sigue abierto', async () => {
    freeOldMoneyCollection();
    const { user } = renderEditor();
    const covers = await screen.findByRole('list', { name: 'Colecciones de portada' });
    await user.click(within(within(covers).getByText('Vintage').closest('li')).getByRole('button', { name: 'Editar' }));
    const dialog = screen.getByRole('dialog', { name: 'Editar presentación de la colección' });
    const exit = stubExitAnimation();
    await user.click(within(dialog).getByRole('button', { name: /Nombre de visualización/ }));
    const options = within(dialog).getByRole('group', { name: 'Colecciones' });
    await user.click(within(options).getByRole('button', { name: 'Old Money' }));
    expect(dialog.parentElement).not.toHaveAttribute('data-closing');
    await expectFadesOut(options, exit);
  });

  it('el diálogo de una colección se desvanece al cerrarlo con Escape, sin cortarse', async () => {
    const { user } = renderEditor();
    const covers = await screen.findByRole('list', { name: 'Colecciones de portada' });
    await user.click(within(within(covers).getByText('Vintage').closest('li')).getByRole('button', { name: 'Editar' }));
    const overlay = screen.getByRole('dialog', { name: 'Editar presentación de la colección' }).parentElement;
    const exit = stubExitAnimation();
    await user.keyboard('{Escape}');
    await expectFadesOut(overlay, exit);
  });

  it('elige la colección de una tarjeta en la lista desplegable y la guarda', async () => {
    freeOldMoneyCollection();
    const { user } = renderEditor();
    const covers = await screen.findByRole('list', { name: 'Colecciones de portada' });
    await user.click(within(within(covers).getByText('Vintage').closest('li')).getByRole('button', { name: 'Editar' }));
    const dialog = screen.getByRole('dialog', { name: 'Editar presentación de la colección' });
    await user.click(within(dialog).getByRole('button', { name: /Nombre de visualización/ }));
    const options = within(dialog).getByRole('group', { name: 'Colecciones' });
    expect(within(options).getByRole('button', { name: 'Vintage' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(options).getByRole('button', { name: 'Streetwear' })).toBeDisabled();

    await user.keyboard('{Escape}');
    expect(within(dialog).queryByRole('group', { name: 'Colecciones' })).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Editar presentación de la colección' })).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /Nombre de visualización/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Old Money' }));
    expect(within(dialog).getByRole('button', { name: /Nombre de visualización/ })).toHaveTextContent('Old Money');
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));
    await user.click(saveButton());
    await waitFor(async () => expect((await publicSite()).colecciones_portada.map((card) => card.estilo)).toContain('old-money'));
  });

  it('tras elegir otra colección, la tarjeta puede volver a la suya dentro del mismo diálogo', async () => {
    freeOldMoneyCollection();
    const { user } = renderEditor();
    const covers = await screen.findByRole('list', { name: 'Colecciones de portada' });
    await user.click(within(within(covers).getByText('Vintage').closest('li')).getByRole('button', { name: 'Editar' }));
    const dialog = screen.getByRole('dialog', { name: 'Editar presentación de la colección' });
    await user.click(within(dialog).getByRole('button', { name: /Nombre de visualización/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Old Money' }));
    await user.click(within(dialog).getByRole('button', { name: /Nombre de visualización/ }));

    const options = within(dialog).getByRole('group', { name: 'Colecciones' });
    expect(within(options).getByRole('button', { name: 'Vintage' })).toBeEnabled();
    expect(within(options).getByRole('button', { name: 'Streetwear' })).toBeDisabled();
  });

  // Pedido del usuario (03/12/2026): el superadmin ordena las tarjetas de colecciones, como las marcas.
  it('reordena las colecciones de portada con el teclado y arrastrando, y Guardar cambios lo refleja en el sitio público', async () => {
    const { user } = renderEditor();
    const covers = await screen.findByRole('list', { name: 'Colecciones de portada' });
    const initial = coverNames();
    const editFirst = within(within(covers).getAllByRole('listitem')[0]).getByRole('button', { name: 'Editar' });
    expect(editFirst).toHaveAccessibleDescription(`Posición 1 de ${initial.length}. Usa las flechas para moverla.`);

    editFirst.focus();
    await user.keyboard('{ArrowRight}');
    expect(coverNames().slice(0, 2)).toEqual([initial[1], initial[0]]);
    expect(editFirst).toHaveFocus();
    expect(screen.getByText(`${initial[0]} movida a la posición 2 de ${initial.length}.`)).toBeInTheDocument();

    const items = within(covers).getAllByRole('listitem');
    fireEvent.dragStart(items.at(-1));
    fireEvent.dragOver(items[0]);
    fireEvent.drop(items[0]);
    expect(coverNames()).toEqual([initial.at(-1), initial[1], initial[0], ...initial.slice(2, -1)]);

    await user.click(saveButton());
    const styleNames = new Map(db.styles.map((style) => [style.slug, style.nombre]));
    await waitFor(async () => expect((await publicSite()).colecciones_portada.map((card) => styleNames.get(card.estilo))).toEqual(coverNames()));
  });

  it('Guardar cambios envía el orden de cada marca y de cada colección de portada, como exige el contrato del PATCH', async () => {
    let body;
    server.events.on('request:start', async ({ request }) => {
      if (request.method === 'PATCH' && new URL(request.url).pathname === '/api/admin/sitio') body = await request.clone().json();
    });
    const { user } = renderEditor();
    await screen.findByRole('img', { name: 'Carhartt' });
    await user.click(saveButton());
    await waitFor(() => expect(body).toBeDefined());
    server.events.removeAllListeners();

    expect(body.marcas.map((brand) => brand.orden)).toEqual(body.marcas.map((_, index) => index + 1));
    expect(body.colecciones_portada.map((card) => card.orden)).toEqual(body.colecciones_portada.map((_, index) => index + 1));
  });

  it('los textos secundarios sobre el fondo del panel usan text-strong: text-muted da 4,26:1 sobre canvas, bajo AA', async () => {
    renderEditor();
    expect(screen.getByText('Cargando Mi página…')).toHaveClass('text-strong');
    await screen.findByRole('heading', { level: 1, name: 'Mi página' });
    expect(screen.getByText('Edita y organiza tu contenido')).toHaveClass('text-strong');
    expect(screen.getByText('Los cambios se aplicarán al guardar.')).toHaveClass('text-strong');
  });

  it('el título de la página, los de cada sección y «+ Añadir marca» van en negro, como en el SVG de 02 Mi página _ Inicio', async () => {
    renderEditor();
    expect(await screen.findByRole('heading', { level: 1, name: 'Mi página' })).toHaveClass('text-ink');
    for (const name of ['Carrusel de marcas', 'Productos destacados', 'Colecciones']) {
      expect(screen.getByRole('heading', { level: 2, name })).toHaveClass('text-ink');
    }
    expect(screen.getByRole('button', { name: '+ Añadir marca' })).toHaveClass('text-ink');
  });

  it('con la lista «Elegir colección» abierta el botón no repite el nombre en pantalla, pero lo conserva para el lector', async () => {
    const { user } = renderEditor();
    const covers = await screen.findByRole('list', { name: 'Colecciones de portada' });
    await user.click(within(within(covers).getByText('Vintage').closest('li')).getByRole('button', { name: 'Editar' }));
    const dialog = screen.getByRole('dialog', { name: 'Editar presentación de la colección' });
    const picker = within(dialog).getByRole('button', { name: /Nombre de visualización/ });
    expect(within(picker).getByText('Vintage')).not.toHaveClass('sr-only');
    await user.click(picker);
    expect(within(picker).getByText('Vintage')).toHaveClass('sr-only');
    expect(picker).toHaveAccessibleName(/Vintage/);
  });

  it('no ofrece añadir colecciones: la portada muestra las que ya tiene', async () => {
    renderEditor();
    await screen.findByRole('list', { name: 'Colecciones de portada' });
    expect(screen.queryByRole('button', { name: /Añadir colección/ })).not.toBeInTheDocument();
  });

  it('el texto alternativo aparece recién al elegir una imagen nueva, como en el wireframe', async () => {
    const { user } = renderEditor();
    const covers = await screen.findByRole('list', { name: 'Colecciones de portada' });
    await user.click(within(within(covers).getByText('Vintage').closest('li')).getByRole('button', { name: 'Editar' }));
    const dialog = screen.getByRole('dialog', { name: 'Editar presentación de la colección' });
    expect(within(dialog).queryByLabelText('Texto alternativo')).not.toBeInTheDocument();
    await user.upload(within(dialog).getByLabelText('Subir imagen'), imageFile());
    expect(within(dialog).getByLabelText('Texto alternativo')).toBeInTheDocument();
  });

  it('los diálogos del editor no llevan el botón Cerrar de la esquina y cierran con Escape', async () => {
    const { user } = renderEditor();
    const covers = await screen.findByRole('list', { name: 'Colecciones de portada' });
    await user.click(within(within(covers).getByText('Vintage').closest('li')).getByRole('button', { name: 'Editar' }));
    const collection = screen.getByRole('dialog', { name: 'Editar presentación de la colección' });
    expect(within(collection).queryByRole('button', { name: 'Cerrar' })).not.toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    const featured = screen.getByRole('list', { name: 'Productos destacados' });
    await user.click(within(featured).getAllByRole('button', { name: 'Editar' })[0]);
    const picker = screen.getByRole('dialog', { name: 'Seleccionar producto destacado' });
    expect(within(picker).queryByRole('button', { name: 'Cerrar' })).not.toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('las acciones compactas del wireframe conservan 44 px en pantallas táctiles', async () => {
    const { user } = renderEditor();
    const featured = await screen.findByRole('list', { name: 'Productos destacados' });
    const edit = within(featured).getAllByRole('button', { name: 'Editar' })[0];
    expect(edit).toHaveClass('min-h-11', 'min-w-11', 'lg:pointer-fine:min-h-0', 'lg:pointer-fine:min-w-0');
    expect(saveButton()).toHaveClass('min-h-11', 'lg:pointer-fine:min-h-9.5');

    await user.click(edit);
    const picker = screen.getByRole('dialog', { name: 'Seleccionar producto destacado' });
    const [select] = await within(picker).findAllByRole('button', { name: /^Selecciona/ });
    expect(select).toHaveClass('min-h-11', 'lg:pointer-fine:min-h-6.25');
  });

  it('los números de página del selector miden 44 px en pantallas táctiles y 28 px con mouse, como el wireframe', async () => {
    const { user } = renderEditor();
    const featured = await screen.findByRole('list', { name: 'Productos destacados' });
    await user.click(within(featured).getAllByRole('button', { name: 'Editar' })[0]);
    const pages = await screen.findByRole('navigation', { name: 'Páginas de productos' });
    for (const name of ['‹ Anterior', '2', '3']) {
      const pageButton = within(pages).getByRole('button', { name });
      expect(pageButton).toHaveClass('min-h-11', 'min-w-11', 'lg:pointer-fine:min-h-7', 'lg:pointer-fine:min-w-7');
      expect(pageButton).not.toHaveClass('min-w-7');
    }
  });

  // Pedido del responsable (26/11/2026): el buscador del selector no dibuja contorno al enfocarlo.
  it('el buscador del selector no dibuja contorno al enfocarlo', async () => {
    const { user } = renderEditor();
    const featured = await screen.findByRole('list', { name: 'Productos destacados' });
    await user.click(within(featured).getAllByRole('button', { name: 'Editar' })[0]);
    const search = within(screen.getByRole('dialog')).getByRole('searchbox', { name: 'Buscar por nombre o SKU' });
    expect(search.closest('label').className).not.toMatch(/focus-within:outline/);
  });

  it('Guardar cambios se dibuja activo aunque no haya cambios, como en el wireframe', async () => {
    renderEditor();
    await screen.findByRole('list', { name: 'Colecciones de portada' });
    expect(saveButton()).toBeEnabled();
  });

  it('una colección oculta conserva el mismo aspecto de tarjeta del wireframe', async () => {
    const { user } = renderEditor();
    const covers = await screen.findByRole('list', { name: 'Colecciones de portada' });
    const streetwear = within(covers).getByText('Streetwear').closest('li');
    await user.click(within(streetwear).getByRole('button', { name: 'Quitar' }));
    expect(streetwear.className).not.toMatch(/opacity/);
  });

  it('oculta una colección de la portada con Quitar', async () => {
    const { user } = renderEditor();
    const covers = await screen.findByRole('list', { name: 'Colecciones de portada' });
    const streetwear = within(covers).getByText('Streetwear').closest('li');
    await user.click(within(streetwear).getByRole('button', { name: 'Quitar' }));
    expect(within(streetwear).getByRole('button', { name: 'Mostrar' })).toBeInTheDocument();
    await user.click(saveButton());
    await waitFor(async () => expect((await publicSite()).colecciones_portada.map((card) => card.estilo)).not.toContain('streetwear'));
  });

  it('rechaza una imagen mayor que VITE_UPLOAD_MAX_MB sin enviarla', async () => {
    const { user } = renderEditor();
    const covers = await screen.findByRole('list', { name: 'Colecciones de portada' });
    await user.click(within(within(covers).getByText('Vintage').closest('li')).getByRole('button', { name: 'Editar' }));
    const dialog = screen.getByRole('dialog', { name: 'Editar presentación de la colección' });
    await user.upload(within(dialog).getByLabelText('Subir imagen'), imageFile(env.uploadMaxMb * MEGABYTE + 1));
    expect(within(dialog).getByText(`La imagen supera ${env.uploadMaxMb} MB.`)).toBeInTheDocument();
    expect(within(dialog).queryByLabelText('Texto alternativo')).not.toBeInTheDocument();
  });

  it('avisa antes de salir con cambios pendientes y Salir navega sin guardar', async () => {
    const { user, router } = renderEditor();
    const covers = await screen.findByRole('list', { name: 'Colecciones de portada' });
    await user.click(within(within(covers).getByText('Streetwear').closest('li')).getByRole('button', { name: 'Quitar' }));
    await user.click(screen.getByRole('link', { name: 'Ir a inventario' }));

    const dialog = screen.getByRole('dialog', { name: '¿Estás seguro de salir?' });
    expect(within(dialog).getByText(/Tienes modificaciones pendientes/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Salir' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/inventario'));
    expect((await publicSite()).colecciones_portada.map((card) => card.estilo)).toContain('streetwear');
  });

  it('Guardar en el aviso de salida guarda y luego navega', async () => {
    const { user, router } = renderEditor();
    const covers = await screen.findByRole('list', { name: 'Colecciones de portada' });
    await user.click(within(within(covers).getByText('Streetwear').closest('li')).getByRole('button', { name: 'Quitar' }));
    await user.click(screen.getByRole('link', { name: 'Ir a inventario' }));
    await user.click(within(screen.getByRole('dialog', { name: '¿Estás seguro de salir?' })).getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/inventario'));
    expect((await publicSite()).colecciones_portada.map((card) => card.estilo)).not.toContain('streetwear');
  });

  // Bordes de cada ventana en su SVG: «02 · Mi página» _ Colección, _ Productos destacados y _ Ventana guardar.
  it('desde lg cada diálogo del editor se ancla a los bordes que le da su SVG y se estira con la ventana', async () => {
    const { user } = renderEditor();
    const covers = await screen.findByRole('list', { name: 'Colecciones de portada' });
    await user.click(within(within(covers).getByText('Vintage').closest('li')).getByRole('button', { name: 'Editar' }));
    const collection = screen.getByRole('dialog', { name: 'Editar presentación de la colección' });
    expectWireframePlacement(collection, { left: 367, right: 150, height: 406 });
    expect(collection.parentElement.className).not.toMatch(/lg:p[lrx]-\[/);
    await user.keyboard('{Escape}');

    await user.click(within(screen.getByRole('list', { name: 'Productos destacados' })).getAllByRole('button', { name: 'Editar' })[0]);
    expectWireframePlacement(screen.getByRole('dialog', { name: 'Seleccionar producto destacado' }), { left: 312, right: 113, height: 441 });
    await user.keyboard('{Escape}');

    await user.click(within(within(covers).getByText('Streetwear').closest('li')).getByRole('button', { name: 'Quitar' }));
    await user.click(screen.getByRole('link', { name: 'Ir a inventario' }));
    expectWireframePlacement(screen.getByRole('dialog', { name: '¿Estás seguro de salir?' }), { left: 581, right: 368, height: 247 });
  });

  it('desde lg las tarjetas de portada, destacados y marcas llenan las seis columnas del wireframe', async () => {
    renderEditor();
    const covers = await screen.findByRole('list', { name: 'Colecciones de portada' });
    const featured = screen.getByRole('list', { name: 'Productos destacados' });
    for (const cards of [covers, featured]) {
      expect(cards).toHaveClass('lg:grid-cols-6', 'lg:gap-6.5');
      expect(cards).not.toHaveClass('lg:flex');
      expect(cards.innerHTML).toContain('lg:aspect-[164/104]');
      expect(cards.innerHTML).not.toContain('lg:w-41');
    }
    const brands = screen.getByRole('list', { name: 'Marcas del carrusel' });
    expect(brands.firstElementChild).toHaveClass('lg:w-[calc((100%-5*--spacing(6.5))/6)]', 'lg:aspect-[164/70]');
  });

  it('el aviso de salida dibuja título y texto en negro con las medidas del SVG de 02 Mi página _ Ventana guardar', async () => {
    const { user } = renderEditor();
    const covers = await screen.findByRole('list', { name: 'Colecciones de portada' });
    await user.click(within(within(covers).getByText('Streetwear').closest('li')).getByRole('button', { name: 'Quitar' }));
    await user.click(screen.getByRole('link', { name: 'Ir a inventario' }));
    const dialog = screen.getByRole('dialog', { name: '¿Estás seguro de salir?' });
    const title = within(dialog).getByRole('heading', { name: '¿Estás seguro de salir?' });
    expect(title).toHaveClass('text-[39.5px]');
    expect(within(dialog).getByText(/Tienes modificaciones pendientes/)).toHaveClass('text-[24.5px]');
    expect(title.parentElement).toHaveClass('text-ink');
    expect(within(dialog).getByRole('button', { name: 'Guardar' })).toHaveClass('text-[28px]!');
    expect(within(dialog).getByRole('button', { name: 'Salir' })).toHaveClass('text-[28px]!');
  });

  it('el diálogo de salida reparte el alto como el SVG: aviso a 15.5 px del título, renglones de 31 px y botones a 27.5 px', async () => {
    const { user } = renderEditor();
    const covers = await screen.findByRole('list', { name: 'Colecciones de portada' });
    await user.click(within(within(covers).getByText('Streetwear').closest('li')).getByRole('button', { name: 'Quitar' }));
    await user.click(screen.getByRole('link', { name: 'Ir a inventario' }));
    const dialog = screen.getByRole('dialog', { name: '¿Estás seguro de salir?' });
    expect(within(dialog).getByText(/Tienes modificaciones pendientes/)).toHaveClass('mt-[15.5px]', 'leading-[31px]');
    expect(within(dialog).getByRole('button', { name: 'Salir' }).parentElement).toHaveClass('pt-[27.5px]');
  });

  it('el diálogo de una colección dibuja en negro el SVG de Colecciones: título DM Sans de 31 px, bajada medium y bloques a su altura', async () => {
    const { user } = renderEditor();
    const covers = await screen.findByRole('list', { name: 'Colecciones de portada' });
    await user.click(within(within(covers).getByText('Vintage').closest('li')).getByRole('button', { name: 'Editar' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Editar presentación de la colección' }));
    const title = dialog.getByRole('heading', { name: 'Editar presentación de la colección' });
    expect(title).toHaveClass('font-bold', 'sm:text-[31px]', 'sm:pt-[27px]');
    expect(title).not.toHaveClass('font-heading');
    expect(title.parentElement).toHaveClass('text-ink');
    expect(dialog.getByText('Personaliza la imagen y el nombre de esta colección')).toHaveClass('font-medium');
    const section = dialog.getByRole('heading', { name: 'Imagen de tarjeta (página principal)' });
    expect(section).toHaveClass('sm:mt-5.75');
    expect(section.nextElementSibling).toHaveClass('sm:mt-5.5');
  });

  it('el aviso de salida no lleva la huella de cerrar', async () => {
    const { user } = renderEditor();
    const covers = await screen.findByRole('list', { name: 'Colecciones de portada' });
    await user.click(within(within(covers).getByText('Streetwear').closest('li')).getByRole('button', { name: 'Quitar' }));
    await user.click(screen.getByRole('link', { name: 'Ir a inventario' }));
    const dialog = screen.getByRole('dialog', { name: '¿Estás seguro de salir?' });
    expect(within(dialog).queryByRole('button', { name: 'Cerrar' })).not.toBeInTheDocument();
  });

  it('«Rotación automática» queda a 30 px de las marcas, como en el SVG de 02 Mi página _ Inicio', async () => {
    renderEditor();
    expect(await screen.findByText('Rotación automática')).toHaveClass('mt-7.5');
  });

  it('mientras carga muestra una sola línea de texto', async () => {
    renderEditor();
    expect(screen.getByText('Cargando Mi página…')).toHaveClass('lg:px-8');
    await screen.findByRole('heading', { level: 1, name: 'Mi página' });
  });

  it('si la carga falla lo dice en una línea, sin otros avisos', async () => {
    server.use(http.get('*/api/admin/sitio', () => errorResponse(503, 'NO_DISPONIBLE', 'caído')));
    renderEditor();
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('No pudimos cargar el contenido de la portada.');
    expect(alert).toHaveClass('lg:px-8');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('si Guardar cambios falla lo dice en una línea junto al botón y conserva el borrador', async () => {
    server.use(http.patch('*/api/admin/sitio', () => errorResponse(422, 'DATOS_INVALIDOS', 'La portada admite como máximo 4 colecciones.')));
    const { user } = renderEditor();
    const covers = await screen.findByRole('list', { name: 'Colecciones de portada' });
    await user.click(within(within(covers).getByText('Streetwear').closest('li')).getByRole('button', { name: 'Quitar' }));
    await user.click(saveButton());
    expect(await screen.findByRole('alert')).toHaveTextContent('La portada admite como máximo 4 colecciones.');
    expect(saveButton()).toBeEnabled();
  });

  it('al guardar bien no muestra ningún aviso', async () => {
    const { user } = renderEditor();
    const covers = await screen.findByRole('list', { name: 'Colecciones de portada' });
    await user.click(within(within(covers).getByText('Streetwear').closest('li')).getByRole('button', { name: 'Quitar' }));
    await user.click(saveButton());
    await waitFor(async () => expect((await publicSite()).colecciones_portada.map((card) => card.estilo)).not.toContain('streetwear'));
    expect(saveButton()).toHaveTextContent('Guardar cambios');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
