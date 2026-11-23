import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { ToastProvider } from '@/components/ui/Toast';
import { AuthProvider } from '@/context/AuthContext';
import { env } from '@/lib/env';
import { apiPath, errorResponse } from '@/mocks/http';
import { server } from '@/mocks/server';
import { adminSocialPosts } from '@/services/adminService';
import { login, logout } from '@/services/authService';
import { listProducts } from '@/services/productService';
import { getSiteContent, listSocialPosts } from '@/services/siteService';
import { RequireRole } from '../shell/RequireRole';
import SocialEditor from './SocialEditor';

async function renderEditor() {
  await login({ email: 'admin@vintagitozzz.test', password: env.mockAdminPassword });
  render(
    <AuthProvider>
      <ToastProvider>
        <MemoryRouter>
          <RequireRole>
            <SocialEditor />
          </RequireRole>
        </MemoryRouter>
      </ToastProvider>
    </AuthProvider>,
  );
  await screen.findByRole('group', { name: 'Red 1' });
  return userEvent.setup();
}

const profile = (position) => screen.getByRole('group', { name: `Red ${position}` });
const post = (position) => screen.getByRole('group', { name: `Publicación ${position}` });
const saveButton = () => screen.getByRole('button', { name: 'Guardar cambios' });

async function save(user) {
  await user.click(saveButton());
  await screen.findByText('Cambios guardados.');
}

afterEach(() => logout());

describe('Redes sociales (P-13, RF-28)', () => {
  it('muestra las redes actuales del sitio y la vista en vivo de la sección de redes', async () => {
    await renderEditor();
    const { perfiles } = await getSiteContent();

    perfiles.forEach((socialProfile, index) => {
      expect(within(profile(index + 1)).getByRole('textbox', { name: 'URL' })).toHaveValue(socialProfile.url);
    });
    expect(saveButton()).toBeDisabled();

    const preview = screen.getByRole('region', { name: 'Vista en vivo' });
    expect(within(preview).getByTitle('Vista en vivo de la sección de redes')).toHaveAttribute('src', '/#redes');
    expect(within(preview).getByRole('button', { name: 'Actualizar' })).toBeInTheDocument();
    expect(within(preview).getByRole('link', { name: /Abrir/ })).toHaveAttribute('target', '_blank');
  });

  it('edita, agrega y quita redes, y la tienda las muestra al guardar', async () => {
    const user = await renderEditor();
    const instagram = within(profile(1)).getByRole('textbox', { name: 'URL' });
    expect(instagram).toHaveAttribute('readonly');

    await user.click(within(profile(1)).getByRole('button', { name: 'Editar' }));
    expect(instagram).toHaveFocus();
    await user.clear(instagram);
    await user.type(instagram, 'https://www.instagram.com/vintagito.nuevo');
    await user.click(within(profile(2)).getByRole('button', { name: 'Quitar' }));
    await user.click(screen.getByRole('button', { name: '+ Agregar red' }));
    await user.type(within(profile(2)).getByRole('textbox', { name: 'URL' }), 'https://www.tiktok.com/@vintagito.tienda');
    await save(user);

    const { perfiles } = await getSiteContent();
    expect(perfiles.map((socialProfile) => socialProfile.url)).toEqual([
      'https://www.instagram.com/vintagito.nuevo',
      'https://www.tiktok.com/@vintagito.tienda',
    ]);
    expect(saveButton()).toBeDisabled();
  });

  it('oculta una red y cambia el orden de las publicaciones en la tienda', async () => {
    const user = await renderEditor();
    const [first, second] = await listSocialPosts();

    await user.click(within(profile(2)).getByRole('button', { name: 'Ocultar' }));
    expect(within(profile(2)).getByRole('button', { name: 'Ocultar' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(within(post(1)).getByRole('button', { name: 'Bajar' }));
    await save(user);

    const { perfiles } = await getSiteContent();
    expect(perfiles).toHaveLength(1);
    const publicPosts = await listSocialPosts();
    expect(publicPosts.slice(0, 2).map((socialPost) => socialPost.imagen)).toEqual([second.imagen, first.imagen]);
  });

  it('oculta una publicación y deja de verse en la tienda', async () => {
    const user = await renderEditor();
    const before = await listSocialPosts();

    await user.click(within(post(1)).getByRole('button', { name: 'Ocultar' }));
    await save(user);

    const after = await listSocialPosts();
    expect(after).toHaveLength(before.length - 1);
    expect(after.map((socialPost) => socialPost.imagen)).not.toContain(before[0].imagen);
  });

  it('vincula una prenda buscada a una publicación', async () => {
    const user = await renderEditor();
    const [{ _id: postId }] = await adminSocialPosts.list();

    await user.type(within(post(1)).getByRole('searchbox', { name: 'Buscar prenda para vincular' }), 'jean{Enter}');
    const results = await within(post(1)).findByRole('list', { name: 'Prendas encontradas' });
    const [firstResult] = within(results).getAllByRole('button');
    const title = firstResult.textContent.replace(/^\+\s*/, '');
    await user.click(firstResult);

    const linked = within(post(1)).getByRole('list', { name: 'Prendas vinculadas' });
    expect(within(linked).getByText(title)).toBeInTheDocument();
    await save(user);

    const { items } = await listProducts({ q: 'jean' });
    const picked = items.find((product) => product.titulo === title);
    const posts = await adminSocialPosts.list();
    expect(posts.find((socialPost) => socialPost._id === postId).product_ids).toContain(picked._id);
  });

  it('da por guardado el cambio aunque falle la recarga y reintentar no duplica la red nueva', async () => {
    const user = await renderEditor();
    const { perfiles: before } = await getSiteContent();
    await user.click(screen.getByRole('button', { name: '+ Agregar red' }));
    await user.type(within(profile(before.length + 1)).getByRole('textbox', { name: 'URL' }), 'https://www.tiktok.com/@vintagito.tienda');
    server.use(http.get(apiPath('/api/admin/redes/perfiles'), () => errorResponse(500, 'ERROR_INTERNO', 'Fallo transitorio')));

    await save(user);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(saveButton()).toBeDisabled();
    const { perfiles: after } = await getSiteContent();
    expect(after).toHaveLength(before.length + 1);
  });

  it('guarda al reintentar aunque antes hayan fallado una creación y la recarga', async () => {
    const user = await renderEditor();
    const { perfiles: before } = await getSiteContent();
    const newUrls = ['https://www.tiktok.com/@vintagito.tienda', 'https://www.instagram.com/vintagito.outlet'];
    for (const [offset, url] of newUrls.entries()) {
      await user.click(screen.getByRole('button', { name: '+ Agregar red' }));
      await user.type(within(profile(before.length + offset + 1)).getByRole('textbox', { name: 'URL' }), url);
    }
    const profilesPath = apiPath('/api/admin/redes/perfiles');
    let creations = 0;
    server.use(
      // Sin respuesta, MSW deja pasar la primera creación al handler real; la segunda cae por red.
      http.post(profilesPath, () => (++creations === 2 ? HttpResponse.error() : undefined)),
      http.get(profilesPath, () => HttpResponse.error()),
    );
    await user.click(saveButton());
    await screen.findByRole('alert');
    server.resetHandlers();

    await save(user);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    const { perfiles: after } = await getSiteContent();
    expect(after.map((socialProfile) => socialProfile.url)).toEqual([...before.map((socialProfile) => socialProfile.url), ...newUrls]);
  });

  it('muestra el error de la API y conserva el cambio cuando la URL no es de Instagram ni TikTok', async () => {
    const user = await renderEditor();
    const { perfiles: before } = await getSiteContent();

    await user.click(within(profile(1)).getByRole('button', { name: 'Editar' }));
    const instagram = within(profile(1)).getByRole('textbox', { name: 'URL' });
    await user.clear(instagram);
    await user.type(instagram, 'https://example.com/vintagito');
    await user.click(saveButton());

    expect(await screen.findByRole('alert')).toHaveTextContent(/Instagram|TikTok/);
    expect(instagram).toHaveValue('https://example.com/vintagito');
    const { perfiles: after } = await getSiteContent();
    expect(after[0].url).toBe(before[0].url);
  });
});
