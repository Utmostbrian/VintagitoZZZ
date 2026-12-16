import { describe, expect, it } from 'vitest';

const API = 'http://localhost';

describe('GET /api/productos (mock)', () => {
  it('filtra por varios estilos a la vez y no expone el costo', async () => {
    const response = await fetch(`${API}/api/productos?estilo=vintage,old-money&limite=60`);
    const body = await response.json();
    expect(body.items.length).toBe(body.total);
    expect(body.items.every((item) => ['sty-vintage', 'sty-old-money'].includes(item.estilo_id._id))).toBe(true);
    expect(JSON.stringify(body)).not.toContain('costo');
  });

  it('no filtra por un estilo ni una colección inactivos, como ProductoService.listar (cambio 50)', async () => {
    const byStyle = await (await fetch(`${API}/api/productos?estilo=y2k`)).json();
    const byCollection = await (await fetch(`${API}/api/productos?coleccion=y2k`)).json();
    expect(byStyle.items).toEqual([]);
    expect(byCollection.items).toEqual([]);

    const mixed = await (await fetch(`${API}/api/productos?estilo=y2k,vintage&limite=60`)).json();
    expect(mixed.items.length).toBeGreaterThan(0);
    expect(mixed.items.every((item) => item.estilo_id._id === 'sty-vintage')).toBe(true);
  });

  it('pagina por cursor sin repetir prendas', async () => {
    const first = await (await fetch(`${API}/api/productos?limite=5`)).json();
    const second = await (await fetch(`${API}/api/productos?limite=5&cursor=${first.siguiente_cursor}`)).json();
    const ids = [...first.items, ...second.items].map((item) => item._id);
    expect(new Set(ids).size).toBe(10);
  });
});

describe('GET /api/productos?q (mock)', () => {
  it('busca por SKU además del nombre', async () => {
    const body = await (await fetch(`${API}/api/productos?q=vtz-0002`)).json();
    expect(body.items.map((item) => item.sku)).toEqual(['VTZ-0002']);
  });
});

describe('GET /api/productos/:id (mock)', () => {
  it('devuelve null en estilo y colección inactivos, como ProductoService.obtener (cambio 50)', async () => {
    const body = await (await fetch(`${API}/api/productos/prd-vtz-0019`)).json();
    expect(body.sku).toBe('VTZ-0019');
    expect(body.estilo_id).toBeNull();
    expect(body.coleccion_id).toBeNull();
  });

  it('puebla estilo y colección activos con { _id, nombre, slug }', async () => {
    const body = await (await fetch(`${API}/api/productos/prd-vtz-0001`)).json();
    expect(body.estilo_id).toEqual({ _id: expect.any(String), nombre: expect.any(String), slug: expect.any(String) });
    expect(body.coleccion_id).toEqual({ _id: expect.any(String), nombre: expect.any(String), slug: expect.any(String) });
  });
});
