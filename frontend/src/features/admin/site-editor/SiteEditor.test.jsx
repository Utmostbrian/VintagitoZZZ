import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, Link, Outlet, RouterProvider } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';
import { ToastProvider } from '@/components/ui/Toast';
import { env } from '@/lib/env';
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
  render(
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>,
  );
  return { user: userEvent.setup(), router };
}

const brandsList = () => screen.getByRole('list', { name: 'Marcas del carrusel' });
const brandNames = () => within(brandsList()).getAllByRole('img').map((image) => image.getAttribute('alt'));
const saveButton = () => screen.getByRole('button', { name: 'Guardar cambios' });
const imageFile = (bytes = 10, name = 'tarjeta.webp') => new File([new Uint8Array(bytes)], name, { type: 'image/webp' });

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

  it('añade una marca con su imagen y la guarda', async () => {
    const { user } = renderEditor();
    await screen.findByRole('img', { name: 'Carhartt' });
    await user.click(screen.getByRole('button', { name: '+ Añadir marca' }));
    const dialog = screen.getByRole('dialog', { name: 'Añadir marca' });
    await user.type(within(dialog).getByLabelText('Nombre de la marca'), 'Levis');
    await user.upload(within(dialog).getByLabelText('Subir imagen'), imageFile(10, 'levis.webp'));
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));

    await user.click(saveButton());
    await waitFor(async () => {
      const levis = (await publicSite()).marcas.at(-1);
      expect(levis).toEqual(expect.objectContaining({ nombre: 'Levis', imagen: expect.stringMatching(/^site\/marca-levis-/) }));
    });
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
    expect(await within(row).findByText('Soleras')).toBeInTheDocument();
    await user.click(within(row).getByRole('button', { name: 'Seleccionar' }));

    expect(within(featured).getByText('Solera Adidas NFL')).toBeInTheDocument();
    await user.click(saveButton());
    await waitFor(async () => expect((await featuredIds())[0]).toBe('prd-vtz-0002'));
  });

  it('el selector pagina con cursor y marca los productos ya destacados', async () => {
    const { user } = renderEditor();
    const featured = await screen.findByRole('list', { name: 'Productos destacados' });
    await user.click(within(featured).getAllByRole('button', { name: 'Quitar' })[0]);
    await user.click(within(featured).getByRole('button', { name: 'Añadir producto' }));
    const dialog = screen.getByRole('dialog', { name: 'Seleccionar producto destacado' });
    expect(await within(dialog).findByText(/^Mostrando 1–6 de \d+ productos$/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Siguiente ›' }));
    expect(await within(dialog).findByText(/^Mostrando 7–12 de \d+ productos$/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: '‹ Anterior' }));
    expect(await within(dialog).findByText(/^Mostrando 1–6 de \d+ productos$/)).toBeInTheDocument();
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
    expect(saveButton()).toBeDisabled();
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
});
