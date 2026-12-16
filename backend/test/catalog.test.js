import { Writable } from 'node:stream';
import mongoose from 'mongoose';
import { Coleccion, GarmentType, hashPassword, Order, Product, Style, User } from '@vintagitozzz/database';
import { startMemoryDb } from '@vintagitozzz/database/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, onTestFinished, vi } from 'vitest';
import app from '../src/app.js';
import cloudinary from '../src/config/cloudinary.js';
import { signAccessToken } from '../src/utils/jwt.js';

let memoryDb;
let style;
let collection;
let garmentType;
let adminToken;
let curadorToken;

// Mock de Cloudinary uploader para pruebas
vi.spyOn(cloudinary.uploader, 'upload_stream').mockImplementation((options, callback) => {
  const stream = new Writable({
    write(_chunk, _encoding, next) {
      next();
    },
    final(done) {
      callback(null, {
        public_id: `${options.folder}/${options.public_id}`,
        resource_type: options.resource_type || 'image',
      });
      done();
    },
  });
  return stream;
});

// PNG de 1x1 píxel para pruebas de subida con magic bytes válidos
const PNG_BUFFER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
  0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89, 0x00, 0x00, 0x00,
  0x0a, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
  0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00, 0x00, 0x00, 0x00, 0x49,
  0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
]);

beforeAll(async () => {
  memoryDb = await startMemoryDb();
  [style, collection, garmentType] = await Promise.all([
    Style.findOne(),
    Coleccion.findOne(),
    GarmentType.findOne(),
  ]);

  const passwordHash = await hashPassword('ClaveAdmin123');
  const [adminUser, curadorUser] = await Promise.all([
    User.create({
      email: 'admin-cat@vintagitozzz.test',
      nombre: 'Admin Cat',
      rol: 'admin',
      password_hash: passwordHash,
      telefono: '59170000001',
    }),
    User.create({
      email: 'curador-cat@vintagitozzz.test',
      nombre: 'Curador Cat',
      rol: 'curador',
      password_hash: passwordHash,
      telefono: '59170000002',
    }),
  ]);

  adminToken = signAccessToken({ id: adminUser.id, email: adminUser.email, rol: adminUser.rol });
  curadorToken = signAccessToken({ id: curadorUser.id, email: curadorUser.email, rol: curadorUser.rol });
});

afterAll(async () => {
  await memoryDb?.stop();
});

describe('Bloque 1: Catálogo público', () => {
  it('GET /api/productos devuelve items, filtros y facetas_talla', async () => {
    await Product.create({
      sku: 'VTZ-CAT-01',
      slug: 'remera-vintage-01',
      titulo: 'Remera Vintage 01',
      precio: 150,
      talla_etiqueta: 'M',
      estado_stock: 'disponible',
      estado_publicacion: 'publicada',
      estilo_id: style._id,
      coleccion_id: collection._id,
      tipo_id: garmentType._id,
      fecha_publicacion: new Date(),
    });

    const res = await request(app).get('/api/productos');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('items');
    expect(res.body).toHaveProperty('total');
    expect(res.body).toHaveProperty('filtros');
    expect(res.body).toHaveProperty('facetas_talla');
    expect(Array.isArray(res.body.items)).toBe(true);
    expect(Array.isArray(res.body.facetas_talla)).toBe(true);
  });

  it('GET /api/productos filtra por slug sin dar 400', async () => {
    const res = await request(app).get(`/api/productos?estilo=${style.slug}&tipo=${garmentType.slug}`);
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBeGreaterThan(0);

    const resInexistente = await request(app).get('/api/productos?estilo=slug-inexistente');
    expect(resInexistente.status).toBe(200);
    expect(resInexistente.body.items).toHaveLength(0);
  });

  // Cambio 50: para el listado público, un estilo o colección inactivos son como uno que no existe; la URL que
  // generaba su chip (/catalogo?estilo=y2k) no puede seguir listando sus prendas.
  it('GET /api/productos no filtra por un estilo ni una colección inactivos', async () => {
    const hiddenStyle = await Style.create({ nombre: 'Estilo Retirado', slug: 'estilo-retirado', activo: false, orden: 98 });
    const hiddenCollection = await Coleccion.create({ nombre: 'Colección Retirada', slug: 'coleccion-retirada', activa: false, estilo_id: hiddenStyle._id });
    const garment = { precio: 90, estado_stock: 'disponible', estado_publicacion: 'publicada', tipo_id: garmentType._id };
    await Product.create([
      { ...garment, sku: 'VTZ-RETIRADA-01', slug: 'retirada-01', titulo: 'Prenda de estilo retirado', estilo_id: hiddenStyle._id, coleccion_id: hiddenCollection._id },
      { ...garment, sku: 'VTZ-VIGENTE-01', slug: 'vigente-01', titulo: 'Prenda de estilo vigente', estilo_id: style._id, coleccion_id: collection._id },
    ]);
    const listedSkus = async (query) => (await request(app).get(`/api/productos?${query}&limite=60`)).body.items.map((item) => item.sku);

    expect(await listedSkus(`estilo=${hiddenStyle.slug}`)).toEqual([]);
    expect(await listedSkus(`estilo=${hiddenStyle._id}`)).toEqual([]);
    expect(await listedSkus(`coleccion=${hiddenCollection.slug}`)).toEqual([]);
    expect(await listedSkus(`coleccion=${hiddenCollection._id}`)).toEqual([]);

    const mixed = await listedSkus(`estilo=${hiddenStyle.slug},${style.slug}`);
    expect(mixed).toContain('VTZ-VIGENTE-01');
    expect(mixed).not.toContain('VTZ-RETIRADA-01');
  });

  // Cambio 55: una colección con lista muestra solo esas prendas, aunque estén asignadas a otra; sin lista, las suyas.
  it('GET /api/productos?coleccion lista las prendas de la colección por SKU o, sin lista, las asignadas', async () => {
    const curatedStyle = await Style.create({ nombre: 'Estilo Curado', slug: 'estilo-curado', orden: 97 });
    const [curated, plain, other] = await Coleccion.create([
      { nombre: 'Colección Curada', slug: 'coleccion-curada', estilo_id: curatedStyle._id, prendas: ['VTZ-LISTA-01', 'VTZ-LISTA-02'] },
      { nombre: 'Colección Sin Lista', slug: 'coleccion-sin-lista', estilo_id: curatedStyle._id },
      { nombre: 'Colección Ajena', slug: 'coleccion-ajena', estilo_id: style._id },
    ]);
    const garment = { precio: 70, estado_stock: 'disponible', estado_publicacion: 'publicada', tipo_id: garmentType._id };
    await Product.create([
      { ...garment, sku: 'VTZ-LISTA-01', slug: 'lista-01', titulo: 'Listada propia', estilo_id: curatedStyle._id, coleccion_id: curated._id },
      { ...garment, sku: 'VTZ-LISTA-02', slug: 'lista-02', titulo: 'Listada de otra colección', estilo_id: style._id, coleccion_id: other._id },
      { ...garment, sku: 'VTZ-FUERA-01', slug: 'fuera-01', titulo: 'Asignada pero fuera de la lista', estilo_id: curatedStyle._id, coleccion_id: curated._id },
      { ...garment, sku: 'VTZ-SIN-LISTA-01', slug: 'sin-lista-01', titulo: 'De la colección sin lista', estilo_id: curatedStyle._id, coleccion_id: plain._id },
    ]);
    const listedSkus = async (query) => (await request(app).get(`/api/productos?${query}&limite=60`)).body.items.map((item) => item.sku).sort();

    expect(await listedSkus(`coleccion=${curated.slug}`)).toEqual(['VTZ-LISTA-01', 'VTZ-LISTA-02']);
    expect(await listedSkus(`coleccion=${plain._id}`)).toEqual(['VTZ-SIN-LISTA-01']);
    expect(await listedSkus(`coleccion=${curated.slug},${plain.slug}`)).toEqual(['VTZ-LISTA-01', 'VTZ-LISTA-02', 'VTZ-SIN-LISTA-01']);
    expect(await listedSkus(`estilo=${curatedStyle.slug}`)).toEqual(['VTZ-FUERA-01', 'VTZ-LISTA-01', 'VTZ-SIN-LISTA-01']);
  });

  it('paginación por cursor estable con orden por precio', async () => {
    await Promise.all([
      Product.create({
        sku: 'VTZ-P1',
        slug: 'p1',
        titulo: 'P1',
        precio: 10,
        estado_stock: 'disponible',
        estado_publicacion: 'publicada',
        estilo_id: style._id,
        coleccion_id: collection._id,
        tipo_id: garmentType._id,
        fecha_publicacion: new Date('2026-01-01'),
      }),
      Product.create({
        sku: 'VTZ-P2',
        slug: 'p2',
        titulo: 'P2',
        precio: 20,
        estado_stock: 'disponible',
        estado_publicacion: 'publicada',
        estilo_id: style._id,
        coleccion_id: collection._id,
        tipo_id: garmentType._id,
        fecha_publicacion: new Date('2026-01-02'),
      }),
    ]);

    const page1 = await request(app).get('/api/productos?orden=precio_asc&limite=1');
    expect(page1.status).toBe(200);
    expect(page1.body.items).toHaveLength(1);
    expect(page1.body.siguiente_cursor).toBeDefined();

    const page2 = await request(app).get(`/api/productos?orden=precio_asc&limite=1&cursor=${page1.body.siguiente_cursor}`);
    expect(page2.status).toBe(200);
    expect(page2.body.items).toHaveLength(1);
    expect(page2.body.items[0]._id).not.toBe(page1.body.items[0]._id);
  });

  // Bug del 15/12/2026: el cursor era la prenda sobrante (la primera de la página siguiente) y la consulta siguiente
  // arranca después de ella, así que cada salto de página perdía una prenda.
  describe('recorrer todas las páginas no salta ninguna prenda', () => {
    const PREFIX = 'Paginada';
    let created;

    beforeAll(async () => {
      created = await Promise.all(
        [30, 10, 20, 40].map((precio, index) =>
          Product.create({
            sku: `VTZ-PAG${index}`,
            slug: `paginada-${index}`,
            titulo: `${PREFIX} ${index}`,
            precio,
            estado_stock: 'disponible',
            estado_publicacion: 'publicada',
            estilo_id: style._id,
            coleccion_id: collection._id,
            tipo_id: garmentType._id,
            fecha_publicacion: new Date(Date.UTC(2026, 0, index + 1)),
          }),
        ),
      );
    });

    async function walk(path, token) {
      const seen = [];
      let cursor = null;
      for (let page = 0; page < created.length + 1; page += 1) {
        const pending = request(app).get(`${path}&limite=1${cursor ? `&cursor=${cursor}` : ''}`);
        const response = await (token ? pending.set('Authorization', `Bearer ${token}`) : pending);
        expect(response.status).toBe(200);
        seen.push(...response.body.items.map((item) => item.titulo));
        cursor = response.body.siguiente_cursor;
        if (!cursor) break;
      }
      return seen;
    }

    it.each([
      ['precio_asc', ['Paginada 1', 'Paginada 2', 'Paginada 0', 'Paginada 3']],
      ['precio_desc', ['Paginada 3', 'Paginada 0', 'Paginada 2', 'Paginada 1']],
      ['novedad', ['Paginada 3', 'Paginada 2', 'Paginada 1', 'Paginada 0']],
    ])('público con orden %s', async (orden, expected) => {
      expect(await walk(`/api/productos?q=${PREFIX}&orden=${orden}`)).toEqual(expected);
    });

    it('panel', async () => {
      expect(await walk(`/api/admin/productos?q=${PREFIX}`, adminToken)).toEqual(['Paginada 3', 'Paginada 2', 'Paginada 1', 'Paginada 0']);
    });
  });

  it('GET /api/productos/:id expone el campo publicaciones', async () => {
    const prenda = await Product.create({
      sku: 'VTZ-PUB-01',
      slug: 'pub-01',
      titulo: 'Prenda con publicaciones',
      precio: 90,
      estado_stock: 'disponible',
      estado_publicacion: 'publicada',
      estilo_id: style._id,
      coleccion_id: collection._id,
      tipo_id: garmentType._id,
    });

    const res = await request(app).get(`/api/productos/${prenda._id}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('publicaciones');
    expect(res.body).not.toHaveProperty('publicaciones_vinculadas');
  });

  // Cambio 50: Y2K quedó inactivo con prendas a la venta; el detalle no lleva a un estilo que el sitio ya no muestra.
  it('GET /api/productos/:id no expone el estilo ni la colección inactivos', async () => {
    const hiddenStyle = await Style.create({ nombre: 'Estilo Inactivo', slug: 'estilo-inactivo', activo: false, orden: 99 });
    const hiddenCollection = await Coleccion.create({ nombre: 'Colección Inactiva', slug: 'coleccion-inactiva', activa: false, estilo_id: hiddenStyle._id });
    const prenda = await Product.create({
      sku: 'VTZ-INACTIVA-01', slug: 'inactiva-01', titulo: 'Prenda de estilo inactivo', precio: 90, estado_stock: 'disponible',
      estado_publicacion: 'publicada', estilo_id: hiddenStyle._id, coleccion_id: hiddenCollection._id, tipo_id: garmentType._id,
    });
    onTestFinished(() =>
      Promise.all([
        Product.deleteOne({ _id: prenda._id }),
        Coleccion.deleteOne({ _id: hiddenCollection._id }),
        Style.deleteOne({ _id: hiddenStyle._id }),
      ]),
    );

    const res = await request(app).get(`/api/productos/${prenda._id}`);

    expect(res.status).toBe(200);
    expect(res.body.estilo_id).toBeNull();
    expect(res.body.coleccion_id).toBeNull();
  });

  it('POST /api/productos/disponibilidad incluye IDs inexistentes como vendida', async () => {
    const prenda = await Product.create({
      sku: 'VTZ-DISP-01',
      slug: 'disp-01',
      titulo: 'Prenda disponible',
      precio: 80,
      estado_stock: 'disponible',
      estado_publicacion: 'publicada',
      estilo_id: style._id,
      coleccion_id: collection._id,
      tipo_id: garmentType._id,
    });

    const ids = [prenda._id.toString(), '507f1f77bcf86cd799439011', 'inexistente-123'];
    const res = await request(app).post('/api/productos/disponibilidad').send({ ids });
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(3);
    expect(res.body[0]).toEqual({ id: prenda._id.toString(), estado_stock: 'disponible' });
    expect(res.body[1]).toEqual({ id: '507f1f77bcf86cd799439011', estado_stock: 'vendida' });
    expect(res.body[2]).toEqual({ id: 'inexistente-123', estado_stock: 'vendida' });
  });
});

describe('Bloque 1: Panel de administración de inventario y taxonomías', () => {
  it('GET /api/admin/productos incluye resumen de inventario', async () => {
    const res = await request(app)
      .get('/api/admin/productos')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('items');
    expect(res.body).toHaveProperty('resumen');
    expect(res.body.resumen).toHaveProperty('total');
    expect(res.body.resumen).toHaveProperty('disponibles');
    expect(res.body.resumen).toHaveProperty('valor_inventario');
  });

  it('POST /api/admin/productos genera SKU automático y omite costo para curador', async () => {
    const body = {
      titulo: 'Campera Retro 90s',
      tipo_id: garmentType._id.toString(),
      coleccion_id: collection._id.toString(),
      precio: 250,
      costo: 100,
      estado_publicacion: 'borrador',
    };

    // Petición de curador: costo debe ser omitido
    const resCurador = await request(app)
      .post('/api/admin/productos')
      .set('Authorization', `Bearer ${curadorToken}`)
      .send(body);

    expect(resCurador.status).toBe(201);
    expect(resCurador.body.sku).toMatch(/^VTZ-\d{4}$/);
    expect(resCurador.body.costo).toBeUndefined();

    // Verificación en base de datos: el curador no puede asignar costo
    const guardado = await Product.findById(resCurador.body._id).select('+costo').lean();
    expect(guardado.costo).toBeNull();
  });

  describe('precio de compra y ganancia bruta por prenda (TRD §5)', () => {
    const adminProduct = (sku, costo) => Product.create({
      sku, slug: sku.toLowerCase(), titulo: `Prenda ${sku}`, coleccion_id: collection._id,
      estilo_id: style._id, tipo_id: garmentType._id, precio: 120, costo,
    });
    const listFor = async (token, sku) => {
      const res = await request(app).get(`/api/admin/productos?q=${sku}`).set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      return res.body.items.find((item) => item.sku === sku);
    };

    it('el admin recibe costo y ganancia_bruta en el listado y en el detalle', async () => {
      const product = await adminProduct('GAN-0001', 45);
      expect(await listFor(adminToken, 'GAN-0001')).toMatchObject({ precio: 120, costo: 45, ganancia_bruta: 75 });

      const detail = await request(app).get(`/api/admin/productos/${product._id}`).set('Authorization', `Bearer ${adminToken}`);
      expect(detail.body).toMatchObject({ precio: 120, costo: 45, ganancia_bruta: 75 });
    });

    it('sin costo cargado el admin recibe costo y ganancia_bruta en null, sin inventar un 0', async () => {
      await adminProduct('GAN-0002', null);
      const item = await listFor(adminToken, 'GAN-0002');
      expect(item.costo).toBeNull();
      expect(item.ganancia_bruta).toBeNull();
    });

    it('el curador no recibe costo ni ganancia_bruta en el listado ni en el detalle', async () => {
      const product = await adminProduct('GAN-0003', 30);
      const item = await listFor(curadorToken, 'GAN-0003');
      expect(item).not.toHaveProperty('costo');
      expect(item).not.toHaveProperty('ganancia_bruta');

      const detail = await request(app).get(`/api/admin/productos/${product._id}`).set('Authorization', `Bearer ${curadorToken}`);
      expect(detail.body).not.toHaveProperty('costo');
      expect(detail.body).not.toHaveProperty('ganancia_bruta');
    });

    it('crear y editar como admin devuelven la ganancia, y editar otro campo no pierde el costo', async () => {
      const created = await request(app).post('/api/admin/productos').set('Authorization', `Bearer ${adminToken}`).send({
        titulo: 'Blazer de lino', tipo_id: garmentType._id.toString(), coleccion_id: collection._id.toString(),
        precio: 200, costo: 80, estado_publicacion: 'borrador',
      });
      expect(created.status).toBe(201);
      expect(created.body).toMatchObject({ costo: 80, ganancia_bruta: 120 });

      const edited = await request(app).patch(`/api/admin/productos/${created.body._id}`)
        .set('Authorization', `Bearer ${adminToken}`).send({ precio: 150 });
      expect(edited.status).toBe(200);
      expect(edited.body).toMatchObject({ precio: 150, costo: 80, ganancia_bruta: 70 });

      const byCurator = await request(app).patch(`/api/admin/productos/${created.body._id}`)
        .set('Authorization', `Bearer ${curadorToken}`).send({ titulo: 'Blazer de lino crudo' });
      expect(byCurator.body).not.toHaveProperty('costo');
      expect(byCurator.body).not.toHaveProperty('ganancia_bruta');
      expect((await Product.findById(created.body._id).select('+costo').lean()).costo).toBe(80);
    });
  });

  describe('pedido que reserva cada prenda, para avanzarlo desde Inventario', () => {
    const reservedProduct = (sku, overrides = {}) => Product.create({
      sku, slug: sku.toLowerCase(), titulo: `Prenda ${sku}`, coleccion_id: collection._id, estilo_id: style._id,
      tipo_id: garmentType._id, precio: 80, estado_stock: 'reservada', ...overrides,
    });
    const listItem = async (token, sku) => {
      const res = await request(app).get(`/api/admin/productos?q=${sku}`).set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(200);
      return res.body.items.find((item) => item.sku === sku);
    };

    it('el admin recibe código, estado y cantidad de prendas del pedido; el curador no', async () => {
      const [first, second] = await Promise.all([reservedProduct('PED-0001'), reservedProduct('PED-0002')]);
      const order = await Order.create({
        codigo_orden: 'ORD-INV-001',
        items: [first, second].map((p) => ({
          product_id: p._id, titulo: p.titulo, sku: p.sku, precio_unitario: p.precio,
        })),
        total: 160,
        estado_flujo: 'confirmado',
        consentimiento: { aceptado: true },
        cliente: { nombre: 'Comprador Sintético', telefono: '59170000098' },
      });
      await Product.updateMany({ _id: { $in: [first._id, second._id] } }, { reservado_orden: order._id });

      expect((await listItem(adminToken, 'PED-0001')).pedido).toEqual({ codigo_orden: 'ORD-INV-001', estado_flujo: 'confirmado', prendas: 2 });
      expect(await listItem(curadorToken, 'PED-0001')).not.toHaveProperty('pedido');
    });

    it('sin pedido o con un pedido que ya no existe, pedido llega en null', async () => {
      await Promise.all([
        reservedProduct('PED-0003', { reservado_orden: null }),
        reservedProduct('PED-0004', { reservado_orden: new mongoose.Types.ObjectId() }),
      ]);
      expect((await listItem(adminToken, 'PED-0003')).pedido).toBeNull();
      expect((await listItem(adminToken, 'PED-0004')).pedido).toBeNull();
    });
  });

  it('POST /api/admin/productos/imagenes sube una imagen y devuelve public_id relativo', async () => {
    const res = await request(app)
      .post('/api/admin/productos/imagenes')
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('archivo', PNG_BUFFER, 'foto.png');

    expect(res.status).toBe(201);
    expect(res.body.public_id).toMatch(/^products\//);
  });

  it('DELETE /api/admin/productos/:id responde 409 si la prenda está en un pedido', async () => {
    const prenda = await Product.create({
      sku: 'VTZ-EN-PEDIDO',
      slug: 'en-pedido',
      titulo: 'Prenda en pedido',
      precio: 300,
      estado_stock: 'vendida',
      estado_publicacion: 'publicada',
      estilo_id: style._id,
      coleccion_id: collection._id,
      tipo_id: garmentType._id,
    });

    await Order.create({
      codigo_orden: 'ORD-TEST-001',
      items: [{
        product_id: prenda._id,
        titulo: prenda.titulo,
        sku: prenda.sku,
        precio_unitario: prenda.precio,
      }],
      total: 300,
      estado_flujo: 'pendiente',
      consentimiento: { aceptado: true },
      cliente: { nombre: 'Comprador Test', telefono: '59170000099' },
    });

    const res = await request(app)
      .delete(`/api/admin/productos/${prenda._id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(409);
    expect(res.body.error.codigo).toBe('CONFLICTO');
  });

  it('Taxonomías: slug automático y rechazo de duplicados en creación', async () => {
    const resEstilo = await request(app)
      .post('/api/admin/estilos')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ nombre: 'Estilo Nuevo Pro' });

    expect(resEstilo.status).toBe(201);
    expect(resEstilo.body.slug).toBe('estilo-nuevo-pro');

    const resDuplicado = await request(app)
      .post('/api/admin/estilos')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ nombre: 'Estilo Nuevo Pro' });

    expect(resDuplicado.status).toBe(409);
  });

  it('Taxonomías: un PATCH solo con nombre conserva la descripción y la visibilidad', async () => {
    const descripcion = 'Descripción que no debe perderse';
    const estiloOculto = await Style.create({ nombre: 'Estilo Oculto', slug: 'estilo-oculto', descripcion, activo: false });
    const coleccionOculta = await Coleccion.create({
      nombre: 'Colección Oculta',
      slug: 'coleccion-oculta',
      estilo_id: style._id,
      descripcion,
      activa: false,
    });
    const patchNombre = (ruta) => request(app).patch(ruta).set('Authorization', `Bearer ${adminToken}`).send({ nombre: 'Renombrada' });

    expect((await patchNombre(`/api/admin/estilos/${estiloOculto._id}`)).status).toBe(200);
    expect((await patchNombre(`/api/admin/colecciones/${coleccionOculta._id}`)).status).toBe(200);

    expect(await Style.findById(estiloOculto._id).lean()).toMatchObject({ nombre: 'Renombrada', descripcion, activo: false });
    expect(await Coleccion.findById(coleccionOculta._id).lean()).toMatchObject({ nombre: 'Renombrada', descripcion, activa: false });

    const reactivar = await request(app)
      .patch(`/api/admin/colecciones/${coleccionOculta._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ activa: true });
    expect(reactivar.status).toBe(200);
    expect((await Coleccion.findById(coleccionOculta._id).lean()).activa).toBe(true);
  });

  it.each([
    ['/api/admin/estilos', { nombre: '   ' }],
    ['/api/admin/tipos', { nombre: '   ' }],
    ['/api/admin/colecciones', { nombre: 'Sin estilo' }],
  ])('Taxonomías: POST %s con datos incompletos responde 422', async (ruta, cuerpo) => {
    const res = await request(app).post(ruta).set('Authorization', `Bearer ${adminToken}`).send(cuerpo);

    expect(res.status).toBe(422);
    expect(res.body.error.codigo).toBe('DATOS_INVALIDOS');
  });

  it('Taxonomías D-04: mover colección actualiza estilo_id en prendas asociadas', async () => {
    const nuevoEstilo = await Style.create({
      nombre: 'Estilo Destino',
      slug: 'estilo-destino',
      orden: 99,
    });

    const coleccionAMover = await Coleccion.create({
      nombre: 'Colección Móvil',
      slug: 'coleccion-movil',
      estilo_id: style._id,
      orden: 99,
    });

    const prendaAsociada = await Product.create({
      sku: 'VTZ-MOV-01',
      slug: 'mov-01',
      titulo: 'Prenda asociada a mover',
      precio: 180,
      estado_stock: 'disponible',
      estado_publicacion: 'publicada',
      estilo_id: style._id,
      coleccion_id: coleccionAMover._id,
      tipo_id: garmentType._id,
    });

    const res = await request(app)
      .patch(`/api/admin/colecciones/${coleccionAMover._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ estilo_id: nuevoEstilo._id.toString() });

    expect(res.status).toBe(200);

    const prendaActualizada = await Product.findById(prendaAsociada._id).lean();
    expect(prendaActualizada.estilo_id.toString()).toBe(nuevoEstilo._id.toString());
  });

  it('RF-16: cambiar el slug de una colección guarda el anterior para redirigirlo', async () => {
    const coleccion = await Coleccion.create({ nombre: 'Colección Renombrada', slug: 'slug-original', estilo_id: style._id });

    const res = await request(app)
      .patch(`/api/admin/colecciones/${coleccion._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ slug: 'slug-nuevo' });

    expect(res.status).toBe(200);
    const guardada = await Coleccion.findById(coleccion._id).lean();
    expect(guardada.slug).toBe('slug-nuevo');
    expect(guardada.slugs_previos).toEqual(['slug-original']);
  });

  it('No permite eliminar un estilo que tiene colecciones (409)', async () => {
    const estiloConColeccion = await Style.create({
      nombre: 'Estilo Con Coleccion',
      slug: 'estilo-con-coleccion',
      orden: 98,
    });

    await Coleccion.create({
      nombre: 'Colección Hija',
      slug: 'coleccion-hija',
      estilo_id: estiloConColeccion._id,
      orden: 98,
    });

    const res = await request(app)
      .delete(`/api/admin/estilos/${estiloConColeccion._id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(409);
  });
});

describe('GET /api/admin/productos: reservadas, luego disponibles y al final agotadas (pedido del 16/12/2026)', () => {
  const PREFIX = 'Agrupada';
  const MINUTE = 60 * 1000;
  // Cada grupo conserva el orden de siempre (_id descendente); una reserva vencida ya cuenta como disponible.
  const EXPECTED = ['Agrupada 5', 'Agrupada 1', 'Agrupada 6', 'Agrupada 3', 'Agrupada 2', 'Agrupada 4', 'Agrupada 0'];
  let created;
  let otherType;

  beforeAll(async () => {
    otherType = await GarmentType.findOne({ _id: { $ne: garmentType._id } });
    const stock = [
      { estado_stock: 'vendida' },
      { estado_stock: 'reservada', reservado_hasta: new Date(Date.now() + 30 * MINUTE) },
      { estado_stock: 'disponible' },
      { estado_stock: 'reservada', reservado_hasta: new Date(Date.now() - MINUTE) },
      { estado_stock: 'vendida' },
      { estado_stock: 'reservada', reservado_hasta: new Date(Date.now() + 30 * MINUTE) },
      { estado_stock: 'disponible' },
    ];
    created = [];
    for (const [index, state] of stock.entries()) {
      created.push(await Product.create({
        sku: `VTZ-AGR${index}`,
        slug: `agrupada-${index}`,
        titulo: `${PREFIX} ${index}`,
        precio: 50,
        ...state,
        estado_publicacion: 'publicada',
        estilo_id: style._id,
        coleccion_id: collection._id,
        tipo_id: [1, 2, 4].includes(index) ? otherType._id : garmentType._id,
      }));
    }
  });

  /** Recorre las páginas con el cursor; `betweenPages` corre después de cada una. */
  async function walk(path, { token = adminToken, limite = 2, betweenPages = async () => {} } = {}) {
    const seen = [];
    let cursor = null;
    for (let page = 0; page <= created.length; page += 1) {
      const response = await request(app)
        .get(`${path}&limite=${limite}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`)
        .set('Authorization', `Bearer ${token}`);
      expect(response.status).toBe(200);
      seen.push(...response.body.items.map((item) => item.titulo));
      cursor = response.body.siguiente_cursor;
      if (!cursor) break;
      await betweenPages();
    }
    return seen;
  }

  it.each([['admin'], ['curador']])('en una página, para el %s', async (role) => {
    const token = role === 'admin' ? adminToken : curadorToken;
    const response = await request(app).get(`/api/admin/productos?q=${PREFIX}&limite=20`).set('Authorization', `Bearer ${token}`);
    expect(response.body.items.map((item) => item.titulo)).toEqual(EXPECTED);
    expect(response.body.siguiente_cursor).toBeNull();
  });

  it('paginando de a 2 cruza de reservadas a disponibles y a agotadas sin repetir ni perder', async () => {
    expect(await walk(`/api/admin/productos?q=${PREFIX}`)).toEqual(EXPECTED);
    expect(await walk(`/api/admin/productos?q=${PREFIX}`, { limite: 1, token: curadorToken })).toEqual(EXPECTED);
  });

  it('respeta q y tipo', async () => {
    expect(await walk(`/api/admin/productos?q=${PREFIX}&tipo=${otherType.slug}`, { limite: 1 }))
      .toEqual(['Agrupada 1', 'Agrupada 2', 'Agrupada 4']);
    expect(await walk('/api/admin/productos?q=VTZ-AGR[0-3]')).toEqual(['Agrupada 1', 'Agrupada 3', 'Agrupada 2', 'Agrupada 0']);
  });

  it('una reserva ya mostrada que vence entre páginas no vuelve a salir entre las disponibles', async () => {
    const shown = created[5];
    await Product.updateOne({ _id: shown._id }, { reservado_hasta: new Date(Date.now() + MINUTE) });
    onTestFinished(async () => {
      vi.useRealTimers();
      await Product.updateOne({ _id: shown._id }, { reservado_hasta: shown.reservado_hasta });
    });
    const afterExpiry = Date.now() + 2 * MINUTE;
    const seen = await walk(`/api/admin/productos?q=${PREFIX}`, {
      limite: 1,
      betweenPages: async () => vi.setSystemTime(afterExpiry),
    });
    expect(seen).toEqual(EXPECTED);
  });
});
