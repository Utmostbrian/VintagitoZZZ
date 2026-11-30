import { beforeEach, describe, expect, it } from 'vitest';
import { ROLES } from '@/context/AuthContext';
import { env } from '@/lib/env';
import { adminSocialProfiles } from '@/services/adminService';
import { login, logout } from '@/services/authService';
import { getSiteContent } from '@/services/siteService';
import { db } from '../../db';

const signInAs = (role) => login({ email: db.users.find((user) => user.rol === role).email, password: env.mockAdminPassword });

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

  it('quita la captura si el enlace nuevo es de otra cuenta y la conserva si es la misma', async () => {
    const [instagram] = await adminSocialProfiles.list();
    expect(instagram.captura).toBeTruthy();
    expect((await adminSocialProfiles.update(instagram._id, { url: `${instagram.url}/?igsh=compartido`, lema: 'Otro lema' })).captura).toEqual(instagram.captura);
    expect((await adminSocialProfiles.update(instagram._id, { url: 'https://www.instagram.com/otra.cuenta' })).captura).toBeNull();
    const site = await getSiteContent();
    expect(site.perfiles.find((profile) => profile._id === instagram._id).captura).toBeNull();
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
