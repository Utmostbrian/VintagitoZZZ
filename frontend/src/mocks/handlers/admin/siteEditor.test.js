import { describe, expect, it } from 'vitest';
import { env } from '@/lib/env';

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

  it('PATCH responde 422 con más de 6 destacados o más de 4 colecciones de portada', async () => {
    await login();
    const seven = Array.from({ length: 7 }, (_, index) => ({ product_id: `prd-vtz-000${index + 1}`, orden: index + 1 }));
    expect((await patchSite({ destacados: seven })).status).toBe(422);
    const card = { estilo: 'vintage', cloudinary_public_id: 'products/liquid_blue_90s1', visible: true };
    expect((await patchSite({ colecciones_portada: Array(5).fill(card) })).status).toBe(422);
  });
});
