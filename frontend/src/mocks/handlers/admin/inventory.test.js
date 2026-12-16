// @vitest-environment node
// El mock lee multipart con el FormData de Node: undici rechaza el File de jsdom.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { env } from '@/lib/env';
import { MISSING_PHOTO_MESSAGE } from '@/lib/imageUpload';
import { DAY_MS } from '@/lib/time';
import { db } from '../../db';

const API = 'http://localhost';
const ADMIN_EMAIL = 'admin@vintagitozzz.test';
const CURATOR_EMAIL = 'curador@vintagitozzz.test';

const call = (path, { method = 'GET', body } = {}) =>
  fetch(`${API}${path}`, {
    method,
    headers: body instanceof FormData || !body ? {} : { 'Content-Type': 'application/json' },
    body: body instanceof FormData || !body ? body : JSON.stringify(body),
  });

const signIn = (email) => call('/api/auth/login', { method: 'POST', body: { email, password: env.mockAdminPassword } });

const imageForm = (type, sizeBytes = 10) => {
  const form = new FormData();
  form.append('archivo', new File([new Uint8Array(sizeBytes)], 'foto', { type }));
  return form;
};

const anyCollection = () => db.collections[0];
const validProduct = () => ({
  titulo: 'Chompa de prueba',
  tipo_id: db.types[0]._id,
  coleccion_id: anyCollection()._id,
  precio: 120,
  costo: 40,
  estado_publicacion: 'borrador',
});

// test/setup.js limpia localStorage, que el entorno node no trae sin --localstorage-file.
vi.stubGlobal('localStorage', { clear: () => {} });

afterEach(() => call('/api/auth/logout', { method: 'POST' }));

describe('GET /api/admin/productos (mock, TRD §4 y §5)', () => {
  it('exige sesión', async () => {
    expect((await call('/api/admin/productos')).status).toBe(401);
  });

  it('devuelve la página, el total y el resumen del inventario completo', async () => {
    await signIn(ADMIN_EMAIL);
    const body = await (await call('/api/admin/productos?limite=6')).json();
    const unsold = db.products.filter((product) => product.estado_stock !== 'vendida');
    expect(body.items).toHaveLength(6);
    expect(body.total).toBe(db.products.length);
    expect(body.siguiente_cursor).toBe(body.items.at(-1)._id);
    expect(body.resumen.total).toBe(db.products.length);
    expect(body.resumen.disponibles + body.resumen.reservadas + body.resumen.agotados).toBe(db.products.length);
    expect(body.resumen.valor_inventario).toBe(unsold.reduce((sum, product) => sum + product.precio, 0));
  });

  it('continúa desde el cursor sin repetir prendas', async () => {
    await signIn(ADMIN_EMAIL);
    const first = await (await call('/api/admin/productos?limite=6')).json();
    const second = await (await call(`/api/admin/productos?limite=6&cursor=${first.siguiente_cursor}`)).json();
    const firstIds = new Set(first.items.map((item) => item._id));
    expect(second.items.some((item) => firstIds.has(item._id))).toBe(false);
  });

  it('busca por nombre o SKU y filtra por tipo de prenda', async () => {
    await signIn(ADMIN_EMAIL);
    const target = db.products[3];
    const bySku = await (await call(`/api/admin/productos?q=${target.sku.toLowerCase()}`)).json();
    expect(bySku.items.map((item) => item._id)).toEqual([target._id]);
    const type = db.types.find((item) => item._id === target.tipo_id);
    const byType = await (await call(`/api/admin/productos?tipo=${type.slug}&limite=60`)).json();
    expect(byType.items.every((item) => item.tipo_id._id === type._id)).toBe(true);
    expect(byType.total).toBe(db.products.filter((product) => product.tipo_id === type._id).length);
  });

  it('nunca entrega el costo al curador', async () => {
    db.products[0].costo = 30;
    await signIn(CURATOR_EMAIL);
    const body = await (await call('/api/admin/productos')).json();
    expect(body.items.every((item) => !('costo' in item))).toBe(true);
    const single = await (await call(`/api/admin/productos/${db.products[0]._id}`)).json();
    expect(single).not.toHaveProperty('costo');
  });
});

describe('orden del listado del panel (mock, como ProductoService.listarAdmin)', () => {
  it('reservadas, disponibles y agotadas, también al cruzar páginas, sin repetir ni perder', async () => {
    await signIn(CURATOR_EMAIL);
    const listed = [];
    let cursor = '';
    do {
      const page = await (await call(`/api/admin/productos?limite=7&cursor=${cursor}`)).json();
      listed.push(...page.items);
      cursor = page.siguiente_cursor;
    } while (cursor);
    const states = listed.map((product) => product.estado_stock);
    expect([...new Set(states)]).toEqual(['reservada', 'disponible', 'vendida']);
    expect(states).toEqual(['reservada', 'disponible', 'vendida'].flatMap((state) => states.filter((item) => item === state)));
    expect(new Set(listed.map((product) => product._id)).size).toBe(db.products.length);
    expect(listed).toHaveLength(db.products.length);
  });
});

describe('alta, edición y baja de prendas (mock, RF-16 y RF-17)', () => {
  it('crea la prenda con SKU correlativo y el estilo de su colección', async () => {
    await signIn(ADMIN_EMAIL);
    const response = await call('/api/admin/productos', { method: 'POST', body: validProduct() });
    const created = await response.json();
    expect(response.status).toBe(201);
    expect(created.estilo_id).toBe(anyCollection().estilo_id);
    expect(created.costo).toBe(40);
    const numbers = db.products.map((product) => Number(product.sku.match(/\d+$/)[0]));
    expect(Number(created.sku.match(/\d+$/)[0])).toBe(Math.max(...numbers));
    expect(new Set(db.products.map((product) => product.sku)).size).toBe(db.products.length);
  });

  it('rechaza con 422 una prenda programada sin fecha o con precio inválido', async () => {
    await signIn(ADMIN_EMAIL);
    const scheduled = await call('/api/admin/productos', { method: 'POST', body: { ...validProduct(), estado_publicacion: 'programada' } });
    expect(scheduled.status).toBe(422);
    const noPrice = await call('/api/admin/productos', { method: 'POST', body: { ...validProduct(), precio: 0 } });
    expect(noPrice.status).toBe(422);
  });

  it('rechaza con 422 publicar o programar una prenda sin fotos y acepta el borrador sin fotos', async () => {
    await signIn(ADMIN_EMAIL);
    const tomorrow = new Date(Date.now() + DAY_MS).toISOString();
    const published = await call('/api/admin/productos', { method: 'POST', body: { ...validProduct(), estado_publicacion: 'publicada' } });
    expect(published.status).toBe(422);
    expect((await published.json()).error.mensaje).toBe(MISSING_PHOTO_MESSAGE);
    const scheduled = { ...validProduct(), estado_publicacion: 'programada', publicar_en: tomorrow, imagenes: [] };
    expect((await call('/api/admin/productos', { method: 'POST', body: scheduled })).status).toBe(422);
    expect((await call('/api/admin/productos', { method: 'POST', body: validProduct() })).status).toBe(201);
  });

  it('rechaza con 422 quitar la última foto de una prenda publicada y la deja como estaba', async () => {
    await signIn(ADMIN_EMAIL);
    const { _id: id, imagenes } = db.products.find((product) => product.estado_publicacion === 'publicada');
    const response = await call(`/api/admin/productos/${id}`, { method: 'PATCH', body: { imagenes: [] } });
    expect(response.status).toBe(422);
    expect(db.products.find((product) => product._id === id).imagenes).toEqual(imagenes);
  });

  it('ignora el costo que envía un curador', async () => {
    await signIn(CURATOR_EMAIL);
    await call('/api/admin/productos', { method: 'POST', body: validProduct() });
    expect(db.products.at(-1).costo).toBeNull();
  });

  it('edita sin cambiar el slug y fija fecha_publicacion al publicar', async () => {
    await signIn(ADMIN_EMAIL);
    const created = await (await call('/api/admin/productos', { method: 'POST', body: validProduct() })).json();
    const response = await call(`/api/admin/productos/${created._id}`, {
      method: 'PATCH',
      body: { titulo: 'Nuevo nombre', estado_publicacion: 'publicada', imagenes: ['products/sintetica'] },
    });
    const updated = await response.json();
    expect(response.status).toBe(200);
    expect(updated.titulo).toBe('Nuevo nombre');
    expect(updated.slug).toBe(created.slug);
    expect(updated.fecha_publicacion).not.toBeNull();
  });

  it('borra una prenda sin pedidos y responde 409 si un pedido la referencia', async () => {
    await signIn(ADMIN_EMAIL);
    const created = await (await call('/api/admin/productos', { method: 'POST', body: validProduct() })).json();
    expect((await call(`/api/admin/productos/${created._id}`, { method: 'DELETE' })).status).toBe(204);
    const ordered = db.orders[0].items[0].product_id;
    expect((await call(`/api/admin/productos/${ordered}`, { method: 'DELETE' })).status).toBe(409);
  });
});

describe('PATCH /api/admin/productos/:id/estado (mock, como VentaManualService)', () => {
  const setStock = (product, estado_stock, estado_actual = product.estado_stock) =>
    call(`/api/admin/productos/${product._id}/estado`, { method: 'PATCH', body: { estado_stock, estado_actual } });
  const today = () => new Date().toISOString().slice(0, 10);
  const financeIncome = async () =>
    (await (await call(`/api/admin/reportes/finanzas?desde=${today()}&hasta=${today()}`)).json()).kpis.ingresos.valor;
  const available = () => db.products.find((product) => product.estado_stock === 'disponible');
  const orderWith = (states, size) => db.orders.find((order) => states.includes(order.estado_flujo) && order.items.length === size);
  const productsOf = (order) => order.items.map((item) => db.products.find((product) => product._id === item.product_id));

  it('Agotado registra un pedido pagado manual sin cliente que finanzas cuenta, y Disponible lo anula', async () => {
    await signIn(ADMIN_EMAIL);
    const product = available();
    const before = await financeIncome();

    const sold = await setStock(product, 'vendida');
    expect(sold.status).toBe(200);
    const { codigo_orden: orderCode } = await sold.json();
    const order = db.orders.find((item) => item.codigo_orden === orderCode);
    expect(order).toMatchObject({ origen: 'manual', cliente_id: null, estado_flujo: 'pagado', total: product.precio });
    expect(order.items).toEqual([expect.objectContaining({ product_id: product._id, costo_unitario: product.costo })]);
    expect(await financeIncome()).toBe(before + product.precio);

    expect((await setStock(product, 'disponible')).status).toBe(200);
    expect(order.estado_flujo).toBe('cancelado');
    expect(product).toMatchObject({ estado_stock: 'disponible', fecha_venta: null });
    expect(await financeIncome()).toBe(before);
    expect((await setStock(product, 'disponible', 'vendida')).status).toBe(409);
  });

  it('devolver una venta web: con una prenda cancela el pedido; con varias solo saca esa prenda y baja el total', async () => {
    await signIn(ADMIN_EMAIL);
    const single = orderWith(['pagado', 'entregado'], 1);
    expect((await setStock(productsOf(single)[0], 'disponible')).status).toBe(200);
    expect(single.estado_flujo).toBe('cancelado');
    expect(single.historial_estados.at(-1)).toMatchObject({ estado: 'cancelado', motivo: 'devolucion' });

    const shared = orderWith(['pagado', 'entregado'], 2);
    const [returned, kept] = productsOf(shared);
    const { estado_flujo: state, total } = shared;
    const returnedPrice = shared.items[0].precio_unitario;
    expect((await setStock(returned, 'disponible')).status).toBe(200);
    expect(shared).toMatchObject({ estado_flujo: state, total: total - returnedPrice });
    expect(shared.items.map((item) => item.product_id)).toEqual([kept._id]);
    expect(returned.estado_stock).toBe('disponible');
    expect(kept.estado_stock).toBe('vendida');
  });

  it('una prenda reservada sigue a su pedido: Agotado lo cobra (confirmándolo si está pendiente) y Disponible lo cancela', async () => {
    await signIn(ADMIN_EMAIL);
    const pending = orderWith(['pendiente'], 1);
    expect((await setStock(productsOf(pending)[0], 'vendida')).status).toBe(200);
    expect(pending.historial_estados.slice(1).map((entry) => entry.estado)).toEqual(['confirmado', 'pagado']);
    expect(productsOf(pending)[0]).toMatchObject({ estado_stock: 'vendida', reservado_orden: null });

    const confirmed = orderWith(['confirmado'], 2);
    expect((await setStock(productsOf(confirmed)[0], 'disponible')).status).toBe(200);
    expect(confirmed.estado_flujo).toBe('cancelado');
    productsOf(confirmed).forEach((product) => expect(product).toMatchObject({ estado_stock: 'disponible', reservado_orden: null }));
  });

  it('si la prenda ya no está como la vio el admin da 409; el curador, 403; un estado que no es Disponible ni Agotado, 422', async () => {
    await signIn(ADMIN_EMAIL);
    const reserved = db.products.find((product) => product.estado_stock === 'reservada' && product.reservado_orden);
    expect((await setStock(reserved, 'vendida', 'disponible')).status).toBe(409);
    expect(reserved.estado_stock).toBe('reservada');
    expect((await setStock(available(), 'reservada')).status).toBe(422);

    await signIn(CURATOR_EMAIL);
    expect((await setStock(available(), 'vendida')).status).toBe(403);
  });
});

describe('POST /api/admin/productos/imagenes (mock, TRD v1.4 4.7)', () => {
  it('devuelve el public_id de la foto subida', async () => {
    await signIn(CURATOR_EMAIL);
    const response = await call('/api/admin/productos/imagenes', { method: 'POST', body: imageForm('image/webp') });
    expect(response.status).toBe(201);
    expect((await response.json()).public_id).toMatch(/^products\//);
  });

  it('rechaza tipos no admitidos (415) y archivos sobre el tope (413)', async () => {
    await signIn(ADMIN_EMAIL);
    expect((await call('/api/admin/productos/imagenes', { method: 'POST', body: imageForm('image/gif') })).status).toBe(415);
    const tooBig = imageForm('image/png', env.uploadMaxMb * 1024 * 1024 + 1);
    expect((await call('/api/admin/productos/imagenes', { method: 'POST', body: tooBig })).status).toBe(413);
  });
});

describe('taxonomías (mock, TRD §4)', () => {
  it('crea una colección con su portada y el slug de su nombre, y lo conserva al renombrarla', async () => {
    await signIn(ADMIN_EMAIL);
    const body = { nombre: 'Gorras 90s', estilo_id: db.styles[0]._id, portada: 'products/gorras' };
    const created = await (await call('/api/admin/colecciones', { method: 'POST', body })).json();
    expect(created.slug).toBe('gorras-90s');
    expect(created.portada).toBe('products/gorras');
    const renamed = await (await call(`/api/admin/colecciones/${created._id}`, { method: 'PATCH', body: { nombre: 'Gorras' } })).json();
    expect(renamed.slug).toBe('gorras-90s');
  });

  it('responde 409 al borrar un estilo, colección o tipo con prendas', async () => {
    await signIn(ADMIN_EMAIL);
    const { estilo_id, coleccion_id, tipo_id } = db.products[0];
    expect((await call(`/api/admin/estilos/${estilo_id}`, { method: 'DELETE' })).status).toBe(409);
    expect((await call(`/api/admin/colecciones/${coleccion_id}`, { method: 'DELETE' })).status).toBe(409);
    expect((await call(`/api/admin/tipos/${tipo_id}`, { method: 'DELETE' })).status).toBe(409);
  });

  it('al cambiar el estilo de una colección, sus prendas pasan al estilo nuevo', async () => {
    await signIn(ADMIN_EMAIL);
    const { _id: productId, coleccion_id, estilo_id: oldStyle } = db.products[0];
    const style = await (await call('/api/admin/estilos', { method: 'POST', body: { nombre: 'Estilo sintético' } })).json();
    await call(`/api/admin/colecciones/${coleccion_id}`, { method: 'PATCH', body: { estilo_id: style._id } });
    const product = await (await call(`/api/admin/productos/${productId}`)).json();
    expect(product.estilo_id._id).toBe(style._id);
    expect(db.products.some((item) => item.estilo_id === oldStyle && item.coleccion_id === coleccion_id)).toBe(false);
  });

  it('borra un tipo sin prendas', async () => {
    await signIn(ADMIN_EMAIL);
    const created = await (await call('/api/admin/tipos', { method: 'POST', body: { nombre: 'Gorras' } })).json();
    expect((await call(`/api/admin/tipos/${created._id}`, { method: 'DELETE' })).status).toBe(204);
    expect(db.types.some((type) => type._id === created._id)).toBe(false);
  });
});
