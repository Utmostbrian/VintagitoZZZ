import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { AuthProvider } from '@/context/AuthContext';
import { env } from '@/lib/env';
import { apiPath, errorResponse } from '@/mocks/http';
import { server } from '@/mocks/server';
import { login, logout } from '@/services/authService';
import { getSiteContent, listSocialPosts } from '@/services/siteService';
import { RequireRole } from '../shell/RequireRole';
import SocialEditor from './SocialEditor';

const profilesPath = apiPath('/api/admin/redes/perfiles');

async function renderPage() {
  await login({ email: 'admin@vintagitozzz.test', password: env.mockAdminPassword });
  render(
    <AuthProvider>
      <MemoryRouter>
        <RequireRole>
          <SocialEditor />
        </RequireRole>
      </MemoryRouter>
    </AuthProvider>,
  );
}

async function renderEditor() {
  await renderPage();
  await screen.findByRole('group', { name: 'Red 1' });
  return userEvent.setup();
}

const profile = (position) => screen.getByRole('group', { name: `Red ${position}` });
const urlField = (position) => within(profile(position)).getByRole('textbox', { name: 'URL' });
const saveButton = () => screen.getByRole('button', { name: 'Guardar cambios' });

async function editUrl(user, position, url) {
  await user.click(within(profile(position)).getByRole('button', { name: 'Editar' }));
  await user.clear(urlField(position));
  await user.type(urlField(position), url);
}

async function save(user) {
  await user.click(saveButton());
  await waitFor(() => expect(saveButton()).toBeDisabled());
  await waitFor(() => expect(saveButton()).not.toHaveAttribute('aria-busy', 'true'));
}

afterEach(() => logout());

describe('Redes sociales (P-13, RF-28)', () => {
  it('muestra las redes actuales y la vista en vivo con los perfiles y las publicaciones de la tienda', async () => {
    await renderEditor();
    const { perfiles } = await getSiteContent();
    const posts = await listSocialPosts();

    perfiles.forEach((socialProfile, index) => expect(urlField(index + 1)).toHaveValue(socialProfile.url));
    expect(saveButton()).toBeDisabled();

    const preview = screen.getByRole('region', { name: 'Vista en vivo' });
    expect(within(preview).getByRole('button', { name: 'Actualizar' })).toBeInTheDocument();
    expect(within(preview).getByRole('link', { name: /Abrir/ })).toHaveAttribute('target', '_blank');
    for (const socialProfile of perfiles) {
      const card = await within(preview).findByRole('article', { name: socialProfile.plataforma === 'tiktok' ? 'TikTok' : 'Instagram' });
      expect(within(card).getByText(socialProfile.lema)).toBeInTheDocument();
      expect(within(card).getByText(`@${socialProfile.usuario}`)).toBeInTheDocument();
      const platformPosts = posts.filter((post) => post.plataforma === socialProfile.plataforma);
      expect(within(card).getAllByRole('img')).toHaveLength(platformPosts.length);
    }
    const tiktok = within(preview).getByRole('article', { name: 'TikTok' });
    posts.filter((post) => post.titulo).forEach((post) => expect(within(tiktok).getByText(post.titulo)).toBeInTheDocument());
  });

  it('solo dibuja lo que trae el wireframe: sin agregar, ocultar, reordenar ni editor de publicaciones', async () => {
    await renderEditor();

    expect(screen.queryByRole('button', { name: /Agregar/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ocultar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Subir' })).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Publicación 1' })).not.toBeInTheDocument();
  });

  it('edita y quita redes, y la tienda las muestra al guardar', async () => {
    const user = await renderEditor();
    expect(urlField(1)).toHaveAttribute('readonly');

    await user.click(within(profile(1)).getByRole('button', { name: 'Editar' }));
    expect(urlField(1)).toHaveFocus();
    await user.clear(urlField(1));
    await user.type(urlField(1), 'https://www.instagram.com/vintagito.nuevo');
    await user.click(within(profile(2)).getByRole('button', { name: 'Quitar' }));
    await save(user);

    const { perfiles } = await getSiteContent();
    expect(perfiles.map((socialProfile) => socialProfile.url)).toEqual(['https://www.instagram.com/vintagito.nuevo']);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('guarda al reintentar aunque antes hayan fallado una actualización y la recarga después de un borrado', async () => {
    const user = await renderEditor();
    const newUrl = 'https://www.tiktok.com/@vintagito.tienda';
    await editUrl(user, 2, newUrl);
    await user.click(within(profile(1)).getByRole('button', { name: 'Quitar' }));
    server.use(
      http.patch(`${profilesPath}/:id`, () => HttpResponse.error()),
      http.get(profilesPath, () => HttpResponse.error()),
    );
    await user.click(saveButton());
    await screen.findByRole('alert');
    server.resetHandlers();

    await save(user);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    const { perfiles } = await getSiteContent();
    expect(perfiles.map((socialProfile) => socialProfile.url)).toEqual([newUrl]);
  });

  it('no deja escribir mientras guarda, así nada de lo escrito se pierde al terminar', async () => {
    const user = await renderEditor();
    const editedUrl = 'https://www.instagram.com/vintagito.nuevo';
    await editUrl(user, 1, editedUrl);
    let releaseUpdate;
    const updatePending = new Promise((resolve) => {
      releaseUpdate = resolve;
    });
    // Sin respuesta, MSW pasa la actualización al handler real recién cuando el test la suelta.
    server.use(http.patch(`${profilesPath}/:id`, () => updatePending));

    await user.click(saveButton());
    await user.type(urlField(1), '.extra');

    expect(urlField(1)).toHaveAttribute('readonly');
    expect(urlField(1)).toHaveValue(editedUrl);
    releaseUpdate();
    await waitFor(() => expect(saveButton()).not.toHaveAttribute('aria-busy', 'true'));
    expect(urlField(1)).toHaveValue(editedUrl);
  });

  it('muestra el error de la API y conserva el cambio cuando la URL no es de Instagram ni TikTok', async () => {
    const user = await renderEditor();
    const { perfiles: before } = await getSiteContent();

    await editUrl(user, 1, 'https://example.com/vintagito');
    await user.click(saveButton());

    expect(await screen.findByRole('alert')).toHaveTextContent(/Instagram|TikTok/);
    expect(urlField(1)).toHaveValue('https://example.com/vintagito');
    const { perfiles: after } = await getSiteContent();
    expect(after[0].url).toBe(before[0].url);
  });

  it('no deja que el enlace de la otra red cambie la plataforma del perfil', async () => {
    const user = await renderEditor();
    const { perfiles: before } = await getSiteContent();
    const otherPlatform = before.find((socialProfile) => socialProfile.plataforma !== before[0].plataforma);

    await editUrl(user, 1, otherPlatform.url.replace(otherPlatform.usuario, 'otra'));
    await user.click(saveButton());

    expect(await screen.findByRole('alert')).toHaveTextContent(/No se guardó/);
    const { perfiles: after } = await getSiteContent();
    expect(after.map((socialProfile) => socialProfile.plataforma)).toEqual(before.map((socialProfile) => socialProfile.plataforma));
  });

  it('en pantallas táctiles anchas los botones conservan 44 px; la medida del SVG solo aplica con puntero fino', async () => {
    await renderEditor();

    expect(within(profile(1)).getByRole('button', { name: 'Editar' })).toHaveClass('size-11', 'lg:pointer-fine:w-7');
    expect(within(profile(1)).getByRole('button', { name: 'Quitar' })).toHaveClass('size-11', 'lg:pointer-fine:w-7');
    expect(saveButton()).toHaveClass('h-11', 'lg:pointer-fine:h-10');
  });

  it('la vista en vivo encoge las dos tarjetas en anchos menores al del wireframe en vez de cortar TikTok', async () => {
    await renderEditor();
    const preview = screen.getByRole('region', { name: 'Vista en vivo' });
    await within(preview).findByRole('article', { name: 'TikTok' });

    const cards = within(preview).getByRole('list');
    // Columnas fijas de 430 px más el margen de 107 px suman 980 px: entre 1024 y 1290 px no caben y la sección recorta.
    expect(cards).not.toHaveClass('lg:grid-cols-[repeat(2,430px)]');
    expect(cards).not.toHaveClass('lg:ml-[107px]');
    expect(cards).toHaveClass('lg:grid-cols-[repeat(2,minmax(0,430px))]', 'lg:ml-[min(107px,9.74%)]', 'lg:mr-[min(119px,10.83%)]');
  });

  it('si no carga, lo dice en una línea de texto', async () => {
    server.use(http.get(profilesPath, () => errorResponse(500, 'ERROR_INTERNO', 'Fallo transitorio')));
    await renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos cargar tus redes: Fallo transitorio');
    expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument();
  });
});
