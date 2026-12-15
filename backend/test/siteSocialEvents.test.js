import { Writable } from 'node:stream';
import { hashPassword, Product, SiteContent, SocialLink, SocialPost, User, Style, Coleccion, GarmentType } from '@vintagitozzz/database';
import { startMemoryDb } from '@vintagitozzz/database/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import app from '../src/app.js';
import cloudinary from '../src/config/cloudinary.js';
import config from '../src/config/env.js';
import { signAccessToken } from '../src/utils/jwt.js';

let memoryDb;
let adminToken;

const PNG_BUFFER = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
  0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89, 0x00, 0x00, 0x00,
  0x0a, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
  0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00, 0x00, 0x00, 0x00, 0x49,
  0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
]);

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

beforeAll(async () => {
  memoryDb = await startMemoryDb();

  const passwordHash = await hashPassword('ClaveAdminSite123');
  const adminUser = await User.create({
    email: 'admin-site@vintagitozzz.test',
    nombre: 'Admin Site',
    rol: 'admin',
    password_hash: passwordHash,
    telefono: '59170000010',
  });

  adminToken = signAccessToken({ id: adminUser.id, email: adminUser.email, rol: adminUser.rol });

  // Sembrado de contenido de sitio
  await SiteContent.create([
    {
      bloque: 'portada',
      cloudinary_public_id: 'site/portada-test',
      texto_alternativo: 'Portada vintage',
      titulo: 'Bienvenido',
    },
    {
      bloque: 'marcas',
      items: [
        { nombre: 'Nike', imagen: '/assets/nike.webp', orden: 1 },
        { nombre: 'Adidas', imagen: '/assets/adidas.webp', orden: 2 },
      ],
    },
    {
      bloque: 'categorias_portada',
      items: [
        { tipo: 'camisetas', cloudinary_public_id: 'products/cam-1', orden: 1 },
      ],
    },
    {
      bloque: 'colecciones_portada',
      items: [
        { estilo: 'vintage', cloudinary_public_id: 'products/col-1', orden: 1, visible: true },
        { estilo: 'oculta', cloudinary_public_id: 'products/col-2', orden: 2, visible: false },
      ],
    },
  ]);

  await SocialLink.create([
    {
      plataforma: 'instagram',
      usuario: 'vintagitozzz',
      url: 'https://instagram.com/vintagitozzz',
      lema: 'Moda retro auténtica',
      visible: true,
      orden: 1,
      captura: { cloudinary_public_id: 'site/perfil-instagram-test', texto_alternativo: 'Perfil de Instagram de prueba' },
    },
    {
      plataforma: 'tiktok',
      usuario: 'vintagitozzz_oculto',
      url: 'https://tiktok.com/@vintagitozzz_oculto',
      lema: 'Videos inéditos',
      visible: false,
      orden: 2,
    },
  ]);
});

afterAll(async () => {
  await memoryDb?.stop();
});

describe('Bloque 2: Sitio, redes y eventos', () => {
  it('GET /api/sitio responde completo con cloudinary_public_id y listas ordenadas', async () => {
    const res = await request(app).get('/api/sitio');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('moneda');
    expect(res.body).toHaveProperty('bloques');
    expect(res.body).toHaveProperty('marcas');
    expect(res.body).toHaveProperty('categorias_portada');
    expect(res.body).toHaveProperty('colecciones_portada');
    expect(res.body).toHaveProperty('perfiles');

    // El campo de imagen debe ser cloudinary_public_id, no public_id
    expect(res.body.bloques.portada).toHaveProperty('cloudinary_public_id');
    expect(res.body.bloques.portada).not.toHaveProperty('public_id');

    // Solo colecciones y perfiles visibles en público
    expect(res.body.colecciones_portada).toHaveLength(1);
    expect(res.body.colecciones_portada[0].estilo).toBe('vintage');
    expect(res.body.perfiles).toHaveLength(1);
    expect(res.body.perfiles[0].usuario).toBe('vintagitozzz');
  });

  // «Escríbenos» del pie abre el chat del negocio (Correcciones 12/12/2026): sin mensaje armado, como un contacto.
  it('GET /api/sitio entrega el enlace al WhatsApp del negocio sin texto de pedido', async () => {
    const res = await request(app).get('/api/sitio');
    expect(res.body.whatsapp_url).toBe(`https://wa.me/${config.WHATSAPP_BUSINESS_PHONE}`);
  });

  it('GET /api/sitio entrega la captura de cada perfil y null cuando no tiene', async () => {
    await SocialLink.create({ plataforma: 'tiktok', usuario: 'sin-captura', url: 'https://tiktok.com/@sin-captura', visible: true, orden: 3 });

    const res = await request(app).get('/api/sitio');
    expect(res.status).toBe(200);
    expect(res.body.perfiles.map(({ usuario, captura }) => [usuario, captura])).toEqual([
      ['vintagitozzz', { cloudinary_public_id: 'site/perfil-instagram-test', texto_alternativo: 'Perfil de Instagram de prueba' }],
      ['sin-captura', null],
    ]);
    await SocialLink.deleteOne({ usuario: 'sin-captura' });
  });

  it('GET /api/admin/sitio y PATCH /api/admin/sitio (Mi página)', async () => {
    const resGet = await request(app)
      .get('/api/admin/sitio')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(resGet.status).toBe(200);
    expect(resGet.body).toHaveProperty('limites_portada');
    expect(resGet.body).toHaveProperty('marcas');
    expect(resGet.body).toHaveProperty('colecciones_portada');

    const resPatch = await request(app)
      .patch('/api/admin/sitio')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        marcas: [{ nombre: 'Puma', imagen: '/assets/puma.webp' }],
      });

    expect(resPatch.status).toBe(200);
    expect(resPatch.body.marcas).toHaveLength(1);
    expect(resPatch.body.marcas[0].nombre).toBe('Puma');
  });

  // Pedido del usuario (03/12/2026): la portada suma Y2K. El límite es configuración (COVER_MAX_*), no un número fijo.
  it('PATCH /api/admin/sitio admite tantas colecciones y destacados como el límite configurado, y ni uno más', async () => {
    const patchSite = (body) => request(app).patch('/api/admin/sitio').set('Authorization', `Bearer ${adminToken}`).send(body);
    const cards = (count) =>
      Array.from({ length: count }, (_, index) => ({ estilo: `estilo-${index}`, cloudinary_public_id: `site/c-${index}`, visible: true }));

    const resGet = await request(app).get('/api/admin/sitio').set('Authorization', `Bearer ${adminToken}`);
    expect(resGet.body.limites_portada).toEqual({
      colecciones: config.COVER_MAX_COLLECTIONS,
      destacados: config.COVER_MAX_FEATURED,
    });
    expect(config.COVER_MAX_COLLECTIONS).toBeGreaterThanOrEqual(5);

    const full = await patchSite({ colecciones_portada: cards(config.COVER_MAX_COLLECTIONS) });
    expect(full.status).toBe(200);
    expect(full.body.colecciones_portada).toHaveLength(config.COVER_MAX_COLLECTIONS);
    expect((await patchSite({ colecciones_portada: cards(config.COVER_MAX_COLLECTIONS + 1) })).status).toBe(422);
    const tooManyFeatured = Array.from({ length: config.COVER_MAX_FEATURED + 1 }, () => ({}));
    expect((await patchSite({ destacados: tooManyFeatured })).status).toBe(422);
    await SiteContent.deleteOne({ bloque: 'colecciones_portada' });
  });

  it('PUT /api/admin/sitio/imagenes/:bloque recibe archivo y texto_alternativo', async () => {
    const res = await request(app)
      .put('/api/admin/sitio/imagenes/catalogo')
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('archivo', PNG_BUFFER, 'banner.png')
      .field('texto_alternativo', 'Nuevo banner de catálogo');

    expect(res.status).toBe(200);
    expect(res.body.bloque).toBe('catalogo');
    expect(res.body.cloudinary_public_id).toMatch(/^site\//);
    expect(res.body.texto_alternativo).toBe('Nuevo banner de catálogo');
  });

  it('/api/admin/redes/perfiles lista perfiles ocultos y guarda lema/usuario', async () => {
    const resList = await request(app)
      .get('/api/admin/redes/perfiles')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(resList.status).toBe(200);
    // Debe listar ambos perfiles: visible y oculto
    expect(resList.body.length).toBeGreaterThanOrEqual(2);

    const resCreate = await request(app)
      .post('/api/admin/redes/perfiles')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        url: 'https://instagram.com/vintagitozzz_extra',
        lema: 'Extra vintage',
        visible: false,
      });

    expect(resCreate.status).toBe(201);
    expect(resCreate.body.usuario).toBe('vintagitozzz_extra');
    expect(resCreate.body.lema).toBe('Extra vintage');
    expect(resCreate.body.visible).toBe(false);
  });

  it('PATCH /api/admin/redes/perfiles/:id quita la captura si el enlace es de otra cuenta y la conserva si es la misma', async () => {
    const captura = { cloudinary_public_id: 'site/perfil-a-cambiar', texto_alternativo: 'Perfil de la cuenta anterior' };
    const perfil = await SocialLink.create({ plataforma: 'tiktok', usuario: 'cuenta-anterior', url: 'https://tiktok.com/@cuenta-anterior', captura });
    const patch = (body) => request(app).patch(`/api/admin/redes/perfiles/${perfil.id}`).set('Authorization', `Bearer ${adminToken}`).send(body);

    const resLema = await patch({ url: 'https://www.tiktok.com/@cuenta-anterior?lang=es', lema: 'Nuevo lema' });
    expect(resLema.status).toBe(200);
    expect(resLema.body.captura).toEqual(captura);

    const resUrl = await patch({ url: 'https://www.tiktok.com/@cuenta-nueva' });
    expect(resUrl.status).toBe(200);
    expect(resUrl.body.captura).toBeNull();
    expect((await SocialLink.findById(perfil.id).lean()).captura).toBeNull();
    await SocialLink.deleteOne({ _id: perfil._id });
  });

  it('POST /api/admin/redes/perfiles rechaza un enlace que no es https de Instagram o TikTok aunque traiga la plataforma', async () => {
    const res = await request(app)
      .post('/api/admin/redes/perfiles')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ plataforma: 'instagram', url: 'javascript:alert(1)' });

    expect(res.status).toBe(400);
    expect(await SocialLink.exists({ url: 'javascript:alert(1)' })).toBeNull();

    const sinUsuario = await request(app)
      .post('/api/admin/redes/perfiles')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ url: 'https://instagram.com/' });
    expect(sinUsuario.status).toBe(422);
  });

  describe('/api/admin/social/publicaciones', () => {
    const publicaciones = '/api/admin/social/publicaciones';
    const asAdmin = (req) => req.set('Authorization', `Bearer ${adminToken}`);
    const validPost = { plataforma: 'instagram', url: 'https://instagram.com/p/panel-valida', texto: 'Drop nuevo' };

    it('rechaza con 422 un cuerpo inválido y no guarda nada', async () => {
      const res = await asAdmin(request(app).post(publicaciones)).send({ plataforma: 'myspace', url: 'javascript:alert(1)' });

      expect(res.status).toBe(422);
      expect(res.body.error.codigo).toBe('DATOS_INVALIDOS');
      expect(await SocialPost.exists({ url: 'javascript:alert(1)' })).toBeNull();
    });

    it('crea la publicación como manual e ignora los campos que el panel no administra', async () => {
      const res = await asAdmin(request(app).post(publicaciones)).send({ ...validPost, origen: 'api', id_externo: 'ig-falso' });

      expect(res.status).toBe(201);
      const saved = await SocialPost.findById(res.body._id).lean();
      expect(saved).toMatchObject({ plataforma: 'instagram', url: validPost.url, texto: 'Drop nuevo', origen: 'manual', id_externo: null });
      await SocialPost.deleteOne({ _id: saved._id });
    });

    it('edita solo con datos válidos y sin tocar campos fuera del esquema', async () => {
      const post = await SocialPost.create({ ...validPost, origen: 'manual' });
      const patch = (body) => asAdmin(request(app).patch(`${publicaciones}/${post.id}`)).send(body);

      expect((await patch({ url: 'notaurl' })).status).toBe(422);
      expect((await patch({ plataforma: 'myspace' })).status).toBe(422);

      const res = await patch({ texto: 'Texto editado', origen: 'api' });
      expect(res.status).toBe(200);
      expect(await SocialPost.findById(post.id).lean()).toMatchObject({ texto: 'Texto editado', origen: 'manual', url: validPost.url });
      await SocialPost.deleteOne({ _id: post._id });
    });

    it('vincular exige una lista de IDs de prenda válidos', async () => {
      const post = await SocialPost.create({ ...validPost, origen: 'manual' });
      const vincular = (body) => asAdmin(request(app).post(`${publicaciones}/${post.id}/vincular`)).send(body);

      expect((await vincular({})).status).toBe(422);
      expect((await vincular({ product_ids: ['no-es-un-id'] })).status).toBe(422);

      const productId = '507f1f77bcf86cd799439011';
      const res = await vincular({ product_ids: [productId] });
      expect(res.status).toBe(200);
      expect(res.body.product_ids).toEqual([productId]);
      await SocialPost.deleteOne({ _id: post._id });
    });
  });

  it('GET /api/social/publicaciones devuelve product_ids como array de IDs, no objetos', async () => {
    const [style, collection, garmentType] = await Promise.all([
      Style.findOne(),
      Coleccion.findOne(),
      GarmentType.findOne(),
    ]);

    const prenda = await Product.create({
      sku: 'VTZ-SOC-01',
      slug: 'prenda-social-01',
      titulo: 'Prenda de Post Social',
      precio: 100,
      estado_stock: 'disponible',
      estado_publicacion: 'publicada',
      estilo_id: style._id,
      coleccion_id: collection._id,
      tipo_id: garmentType._id,
    });

    await SocialPost.create({
      plataforma: 'instagram',
      url: 'https://instagram.com/p/test123',
      origen: 'manual',
      fecha: new Date(),
      product_ids: [prenda._id],
    });

    const res = await request(app).get('/api/social/publicaciones');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    const post = res.body.find((p) => p.url === 'https://instagram.com/p/test123');
    expect(post).toBeDefined();
    expect(Array.isArray(post.product_ids)).toBe(true);
    expect(post.product_ids[0]).toBe(prenda._id.toString());
  });

  it('POST /api/eventos acepta los 5 eventos enviados por el frontend (RF-25) sin dar 422', async () => {
    const eventos = [
      { tipo: 'view_item_list', lista: 'catalogo', product_ids: ['prd-1', 'prd-2'] },
      { tipo: 'select_item', product_id: '507f1f77bcf86cd799439011', lista: 'catalogo', posicion: 1 },
      { tipo: 'view_item', product_id: '507f1f77bcf86cd799439011', precio: 150 },
      { tipo: 'add_to_cart', product_id: '507f1f77bcf86cd799439011', precio: 150 },
      { tipo: 'begin_checkout', prendas: ['507f1f77bcf86cd799439011'], total: 150 },
    ];

    for (const evento of eventos) {
      const res = await request(app).post('/api/eventos').send(evento);
      expect(res.status).toBe(204);
    }
  });
});
