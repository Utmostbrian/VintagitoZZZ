import { describe, expect, it } from 'vitest';
import { env } from '@/lib/env';
import { db } from '@/mocks/db';

const API = 'http://localhost';
const MEGABYTE = 1024 * 1024;

const login = () =>
  fetch(`${API}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@vintagitozzz.test', password: env.mockAdminPassword }),
  });

const imageForm = ({ altText = 'Prendas vintage sobre una manta', type = 'image/webp', bytes = 10 } = {}) => {
  const form = new FormData();
  form.append('archivo', new File([new Uint8Array(bytes)], 'foto.webp', { type }));
  form.append('texto_alternativo', altText);
  return form;
};

const putImage = (block, form) => fetch(`${API}/api/admin/sitio/imagenes/${block}`, { method: 'PUT', body: form });

const patchSite = (body) =>
  fetch(`${API}/api/admin/sitio`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

const publicSite = () => fetch(`${API}/api/sitio`).then((response) => response.json());

describe('Editar página (mock, RF-26)', () => {
  it('sin sesión responde 401', async () => {
    expect((await fetch(`${API}/api/admin/sitio`)).status).toBe(401);
  });

  it('GET /api/admin/sitio incluye las colecciones de portada ocultas', async () => {
    await login();
    await patchSite({ colecciones_portada: [{ estilo: 'vintage', cloudinary_public_id: 'products/liquid_blue_90s1', visible: false }] });
    const body = await (await fetch(`${API}/api/admin/sitio`)).json();
    expect(body.colecciones_portada).toEqual([
      expect.objectContaining({ estilo: 'vintage', visible: false, orden: 1 }),
    ]);
    expect((await publicSite()).colecciones_portada).toEqual([]);
  });

  it('PUT de imagen sin texto alternativo responde 422', async () => {
    await login();
    const response = await putImage('portada', imageForm({ altText: '  ' }));
    expect(response.status).toBe(422);
  });

  it('PUT de imagen reemplaza el bloque y GET /api/sitio devuelve el nuevo public_id', async () => {
    await login();
    const response = await putImage('portada', imageForm());
    const body = await response.json();
    expect(response.status).toBe(200);
    expect(body.cloudinary_public_id).toMatch(/^site\/portada-/);
    expect((await publicSite()).bloques.portada).toEqual({
      cloudinary_public_id: body.cloudinary_public_id,
      texto_alternativo: 'Prendas vintage sobre una manta',
    });
  });

  it('PUT rechaza con 413 una imagen mayor que VITE_UPLOAD_MAX_MB y con 415 un tipo no admitido', async () => {
    await login();
    expect((await putImage('portada', imageForm({ bytes: env.uploadMaxMb * MEGABYTE + 1 }))).status).toBe(413);
    expect((await putImage('portada', imageForm({ type: 'image/gif' }))).status).toBe(415);
  });

  it('PATCH guarda el orden de las marcas tal como llega', async () => {
    await login();
    const marcas = [
      { nombre: 'Nike', imagen: '/assets/brands/nike.webp' },
      { nombre: 'Puma', imagen: '/assets/brands/puma.webp' },
    ];
    expect((await patchSite({ marcas })).status).toBe(200);
    expect((await publicSite()).marcas).toEqual([
      { nombre: 'Nike', imagen: '/assets/brands/nike.webp', orden: 1 },
      { nombre: 'Puma', imagen: '/assets/brands/puma.webp', orden: 2 },
    ]);
  });

  it('PATCH con destacados actualiza GET /api/productos/destacados en el orden elegido (RF-06)', async () => {
    await login();
    await patchSite({
      destacados: [
        { product_id: 'prd-vtz-0003', orden: 1 },
        { product_id: 'prd-vtz-0001', orden: 2 },
      ],
    });
    const featured = await (await fetch(`${API}/api/productos/destacados`)).json();
    expect(featured.map((product) => product._id)).toEqual(['prd-vtz-0003', 'prd-vtz-0001']);
  });

  it('PATCH responde 422 con más destacados o más colecciones de portada que limites_portada', async () => {
    await login();
    const { limites_portada: limits } = await (await fetch(`${API}/api/admin/sitio`)).json();
    const tooManyFeatured = Array.from({ length: limits.destacados + 1 }, (_, index) => ({ product_id: `prd-vtz-000${index + 1}`, orden: index + 1 }));
    expect((await patchSite({ destacados: tooManyFeatured })).status).toBe(422);
    const card = { estilo: 'vintage', cloudinary_public_id: 'products/liquid_blue_90s1', visible: true };
    expect((await patchSite({ colecciones_portada: Array(limits.colecciones + 1).fill(card) })).status).toBe(422);
  });

  // Pedido del usuario (03/12/2026, cambio 45; Y2K fuera desde el cambio 49): cada estilo activo tiene su tarjeta en la
  // portada; las tarjetas del seed caben en el límite y se guardan.
  it('la portada del seed muestra cada estilo activo, sin Y2K, y el límite admite guardarla tal cual', async () => {
    await login();
    const admin = await (await fetch(`${API}/api/admin/sitio`)).json();
    const coverStyles = (await publicSite()).colecciones_portada.map((card) => card.estilo);
    expect(coverStyles.toSorted()).toEqual(db.styles.filter((style) => style.activo).map((style) => style.slug).toSorted());
    expect(coverStyles).not.toContain('y2k');
    expect(admin.colecciones_portada.length).toBeLessThanOrEqual(admin.limites_portada.colecciones);
    expect((await patchSite({ colecciones_portada: admin.colecciones_portada })).status).toBe(200);
  });
});
