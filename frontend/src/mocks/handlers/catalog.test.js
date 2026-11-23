import { describe, expect, it } from 'vitest';

const API = 'http://localhost';

describe('GET /api/productos (mock)', () => {
  it('filtra por varios estilos a la vez y no expone el costo', async () => {
    const response = await fetch(`${API}/api/productos?estilo=vintage,old-money&limite=60`);
    const body = await response.json();
    expect(body.items.length).toBe(body.total);
    expect(body.items.every((item) => ['sty-vintage', 'sty-old-money'].includes(item.estilo_id))).toBe(true);
    expect(JSON.stringify(body)).not.toContain('costo');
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
