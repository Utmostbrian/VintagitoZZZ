import { beforeEach, describe, expect, it } from 'vitest';
import { ROLES } from '@/context/AuthContext';
import { env } from '@/lib/env';
import { adminSocialPosts, adminSocialProfiles } from '@/services/adminService';
import { login, logout } from '@/services/authService';
import { getProduct } from '@/services/productService';
import { getSiteContent, listSocialPosts } from '@/services/siteService';
import { db } from '../../db';

const signInAs = (role) => login({ email: db.users.find((user) => user.rol === role).email, password: env.mockAdminPassword });
const linkedProduct = () => db.products.find((product) => product.estado_publicacion === 'publicada');

describe('perfiles sociales del panel (mock, RF-28)', () => {
  beforeEach(() => signInAs(ROLES.admin));

  it('lista todos los perfiles, también los ocultos, ordenados', async () => {
    const profiles = await adminSocialProfiles.list();
    expect(profiles.map((profile) => profile.url)).toEqual(db.site.perfiles.map((profile) => profile.url));
    expect(profiles.every((profile) => profile._id)).toBe(true);
  });

  it('agrega un perfil y deriva plataforma y usuario de la URL', async () => {
    const created = await adminSocialProfiles.create({ url: 'https://www.tiktok.com/@otra.cuenta', orden: 3 });
    expect(created).toMatchObject({ plataforma: 'tiktok', usuario: 'otra.cuenta', visible: true, orden: 3 });
    const site = await getSiteContent();
    expect(site.perfiles.map((profile) => profile.usuario)).toContain('otra.cuenta');
  });

  it('rechaza con 422 una URL que no es de Instagram ni de TikTok', async () => {
    await expect(adminSocialProfiles.create({ url: 'https://example.com/tienda' })).rejects.toMatchObject({ status: 422 });
    await expect(adminSocialProfiles.create({ url: 'http://www.instagram.com/tienda' })).rejects.toMatchObject({ status: 422 });
  });

  it('ocultar y reordenar se refleja en GET /api/sitio', async () => {
    const [first, second] = await adminSocialProfiles.list();
    await adminSocialProfiles.update(first._id, { orden: 2 });
    await adminSocialProfiles.update(second._id, { orden: 1 });
    let site = await getSiteContent();
    expect(site.perfiles.map((profile) => profile.url)).toEqual([second.url, first.url]);
    await adminSocialProfiles.update(second._id, { visible: false });
    site = await getSiteContent();
    expect(site.perfiles.map((profile) => profile.url)).toEqual([first.url]);
  });

  it('elimina un perfil con 204 y responde 404 si no existe', async () => {
    const [first] = await adminSocialProfiles.list();
    await expect(adminSocialProfiles.remove(first._id)).resolves.toBeNull();
    await expect(adminSocialProfiles.update(first._id, { visible: true })).rejects.toMatchObject({ status: 404 });
  });

  it('exige sesión de administrador', async () => {
    await signInAs(ROLES.curator);
    await expect(adminSocialProfiles.list()).rejects.toMatchObject({ status: 403 });
    await logout();
    await expect(adminSocialProfiles.create({ url: 'https://www.instagram.com/x' })).rejects.toMatchObject({ status: 401 });
  });
});

describe('publicaciones sociales del panel (mock, RF-14 y RF-28)', () => {
  beforeEach(() => signInAs(ROLES.admin));

  it('lista las publicaciones con las prendas vinculadas por id', async () => {
    const posts = await adminSocialPosts.list();
    const [seedPost] = db.site.publicaciones;
    const seedIds = db.products.filter((product) => seedPost.productos.includes(product.slug)).map((product) => product._id);
    expect(posts[0]).toMatchObject({ url: seedPost.url, product_ids: seedIds, visible: true });
    expect(posts[0]).not.toHaveProperty('productos');
  });

  it('agrega una publicación manual vinculada a una prenda, con su imagen', async () => {
    const product = linkedProduct();
    const created = await adminSocialPosts.create({
      url: 'https://www.instagram.com/p/abc123',
      texto: 'Look de la semana',
      product_ids: [product._id],
    });
    expect(created).toMatchObject({ plataforma: 'instagram', origen: 'manual', imagen: product.imagenes[0], product_ids: [product._id] });
    const publicPosts = await listSocialPosts();
    expect(publicPosts.map((post) => post.url)).toContain('https://www.instagram.com/p/abc123');
  });

  it('rechaza con 422 una prenda inexistente o una URL ajena', async () => {
    await expect(adminSocialPosts.create({ url: 'https://www.instagram.com/p/x', product_ids: ['prd-no-existe'] })).rejects.toMatchObject({ status: 422 });
    await expect(adminSocialPosts.create({ url: 'https://example.com/p/x', product_ids: [] })).rejects.toMatchObject({ status: 422 });
  });

  it('ocultar y reordenar una publicación se refleja en la landing', async () => {
    const [first, second] = await adminSocialPosts.list();
    await adminSocialPosts.update(first._id, { visible: false });
    await adminSocialPosts.update(second._id, { orden: 0 });
    const publicPosts = await listSocialPosts();
    expect(publicPosts).toHaveLength(db.site.publicaciones.length - 1);
    expect(publicPosts[0].url).toBe(second.url);
    expect(publicPosts[0].imagen).toBe(second.imagen);
  });

  it('una publicación oculta tampoco aparece en el detalle de sus prendas', async () => {
    const [first] = await adminSocialPosts.list();
    await adminSocialPosts.update(first._id, { visible: false });
    const detail = await getProduct(first.product_ids[0]);
    expect(detail.publicaciones.map((post) => post.imagen)).not.toContain(first.imagen);
  });

  it('cambia las prendas vinculadas y elimina la publicación', async () => {
    const [first] = await adminSocialPosts.list();
    const product = linkedProduct();
    const updated = await adminSocialPosts.update(first._id, { product_ids: [product._id] });
    expect(updated.product_ids).toEqual([product._id]);
    await adminSocialPosts.remove(first._id);
    expect((await adminSocialPosts.list()).map((post) => post._id)).not.toContain(first._id);
  });

  it('exige sesión de administrador', async () => {
    await signInAs(ROLES.curator);
    await expect(adminSocialPosts.list()).rejects.toMatchObject({ status: 403 });
  });
});
