import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { Product, Order, Style, Coleccion, GarmentType, BusinessDocument, User, hashPassword } from '@vintagitozzz/database';
import { startMemoryDb } from '@vintagitozzz/database/testing';
import app from '../src/app.js';
import ReporteService from '../src/services/ReporteService.js';
import { stripExif } from '../src/utils/stripExif.js';
import cloudinary from '../src/config/cloudinary.js';
import { signAccessToken } from '../src/utils/jwt.js';
import { acquireLock } from '../src/jobs/index.js';

let memoryDb;
let adminToken;
let curadorToken;

beforeAll(async () => {
  memoryDb = await startMemoryDb();

  const passwordHash = await hashPassword('Password123');
  const [admin, curador] = await Promise.all([
    User.create({
      nombre: 'Admin Integridad',
      email: 'admin.integridad@vintagitozzz.com',
      password_hash: passwordHash,
      rol: 'admin',
      activo: true,
      telefono: '59170000001',
    }),
    User.create({
      nombre: 'Curador Integridad',
      email: 'curador.integridad@vintagitozzz.com',
      password_hash: passwordHash,
      rol: 'curador',
      activo: true,
      telefono: '59170000002',
    }),
  ]);

  adminToken = signAccessToken({ id: admin.id, email: admin.email, rol: admin.rol });
  curadorToken = signAccessToken({ id: curador.id, email: curador.email, rol: curador.rol });
});

afterAll(async () => {
  await memoryDb?.stop();
});

describe('Issue #52: Integridad del ciclo de vida de pedidos y concurrencia (P0)', () => {
  let estilo;
  let coleccion;
  let tipo;

  beforeEach(async () => {
    estilo = await Style.create({ nombre: 'Vintage Test', slug: `vint-${Date.now()}` });
    coleccion = await Coleccion.create({ nombre: 'Col Test', estilo_id: estilo._id, slug: `col-${Date.now()}` });
    tipo = await GarmentType.create({ nombre: 'Camisa', slug: `tipo-${Date.now()}` });
  });

  it('dos peticiones simultáneas con la misma Idempotency-Key crean una sola orden y devuelven 200/201 idéntico', async () => {
    const prenda = await Product.create({
      titulo: 'Chaqueta de Cuero 80s',
      sku: `VTZ-${Date.now()}`,
      slug: `chaqueta-cuero-${Date.now()}`,
      estilo_id: estilo._id,
      coleccion_id: coleccion._id,
      tipo_id: tipo._id,
      precio: 150,
      costo: 50,
      estado_stock: 'disponible',
      estado_publicacion: 'publicada',
      fecha_publicacion: new Date(),
    });

    const key = `idem-concurrent-${Date.now()}`;
    const payload = {
      ids: [prenda._id.toString()],
      nombre: 'Comprador Concurrente',
      telefono: '59170001122',
      consentimiento: { aceptado: true },
    };

    // Lanzar dos peticiones concurrentes con la misma clave
    const [res1, res2] = await Promise.all([
      request(app).post('/api/pedidos').set('Idempotency-Key', key).send(payload),
      request(app).post('/api/pedidos').set('Idempotency-Key', key).send(payload),
    ]);

    expect([200, 201]).toContain(res1.status);
    expect([200, 201]).toContain(res2.status);

    // Ambas peticiones deben devolver exactamente el mismo código de orden
    expect(res1.body.pedido.codigo_orden).toBe(res2.body.pedido.codigo_orden);

    // En la base de datos debe existir exactamente una orden para esa clave
    const totalOrdenes = await Order.countDocuments({ idempotency_key: key });
    expect(totalOrdenes).toBe(1);
  });

  it('rechaza con 409 una misma clave de idempotencia enviada con contenido distinto sin crear orden', async () => {
    const p1 = await Product.create({
      titulo: 'Prenda A',
      sku: `VTZ-A-${Date.now()}`,
      slug: `prenda-a-${Date.now()}`,
      estilo_id: estilo._id,
      coleccion_id: coleccion._id,
      tipo_id: tipo._id,
      precio: 50,
      estado_stock: 'disponible',
      estado_publicacion: 'publicada',
      fecha_publicacion: new Date(),
    });

    const p2 = await Product.create({
      titulo: 'Prenda B',
      sku: `VTZ-B-${Date.now()}`,
      slug: `prenda-b-${Date.now()}`,
      estilo_id: estilo._id,
      coleccion_id: coleccion._id,
      tipo_id: tipo._id,
      precio: 60,
      estado_stock: 'disponible',
      estado_publicacion: 'publicada',
      fecha_publicacion: new Date(),
    });

    const key = `idem-mismatch-${Date.now()}`;
    const primerRes = await request(app)
      .post('/api/pedidos')
      .set('Idempotency-Key', key)
      .send({
        ids: [p1._id.toString()],
        nombre: 'Comprador A',
        telefono: '59170003344',
        consentimiento: { aceptado: true },
      });
    expect(primerRes.status).toBe(201);

    // Mismo key con producto distinto
    const segundoRes = await request(app)
      .post('/api/pedidos')
      .set('Idempotency-Key', key)
      .send({
        ids: [p2._id.toString()],
        nombre: 'Comprador B',
        telefono: '59170005566',
        consentimiento: { aceptado: true },
      });

    expect(segundoRes.status).toBe(409);
    expect(segundoRes.body.error.codigo).toBe('IDEMPOTENCIA_CONFLICTO');

    // No debe haber creado una segunda orden
    const total = await Order.countDocuments({ idempotency_key: key });
    expect(total).toBe(1);
  });

  it('comprueba que la prenda continúa asociada al pedido antes de confirmar o pagar', async () => {
    const prenda = await Product.create({
      titulo: 'Chaqueta Especial',
      sku: `VTZ-ESP-${Date.now()}`,
      slug: `chaqueta-esp-${Date.now()}`,
      estilo_id: estilo._id,
      coleccion_id: coleccion._id,
      tipo_id: tipo._id,
      precio: 200,
      estado_stock: 'disponible',
      estado_publicacion: 'publicada',
      fecha_publicacion: new Date(),
    });

    const resPedido = await request(app)
      .post('/api/pedidos')
      .set('Idempotency-Key', `idem-guard-${Date.now()}`)
      .send({
        ids: [prenda._id.toString()],
        nombre: 'Cliente A',
        telefono: '59170007788',
        consentimiento: { aceptado: true },
      });

    const codigo = resPedido.body.pedido.codigo_orden;

    // Simulamos que la prenda fue reasignada a otra reserva o liberada por error
    await Product.updateOne({ _id: prenda._id }, { $set: { reservado_orden: new mongoose.Types.ObjectId() } });

    // Intentar confirmar debe fallar con 409 CONFLICTO_INVENTARIO
    const resConfirmar = await request(app)
      .patch(`/api/admin/pedidos/${codigo}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ estado: 'confirmado' });

    expect(resConfirmar.status).toBe(409);
    expect(resConfirmar.body.error.codigo).toBe('CONFLICTO_INVENTARIO');
  });

  it('ciclo completo: la prenda queda reservada, vendida al pagar y no admite saltos de estado', async () => {
    const prenda = await Product.create({
      titulo: 'Polera Ciclo Completo',
      sku: `VTZ-CICLO-${Date.now()}`,
      slug: `polera-ciclo-${Date.now()}`,
      estilo_id: estilo._id,
      coleccion_id: coleccion._id,
      tipo_id: tipo._id,
      precio: 120,
      estado_stock: 'disponible',
      estado_publicacion: 'publicada',
      fecha_publicacion: new Date(),
    });
    const cambiarEstado = (codigo, estado) =>
      request(app).patch(`/api/admin/pedidos/${codigo}`).set('Authorization', `Bearer ${adminToken}`).send({ estado });

    const resPedido = await request(app)
      .post('/api/pedidos')
      .set('Idempotency-Key', `idem-ciclo-${Date.now()}`)
      .send({ ids: [prenda._id.toString()], nombre: 'Cliente Ciclo', telefono: '59170001122', consentimiento: { aceptado: true } });
    expect(resPedido.status).toBe(201);
    const codigo = resPedido.body.pedido.codigo_orden;
    expect((await Product.findById(prenda._id)).reservado_orden).toBeTruthy();

    const salto = await cambiarEstado(codigo, 'pagado');
    expect(salto.status).toBe(409);
    expect(salto.body.error.codigo).toBe('TRANSICION_INVALIDA');

    expect((await cambiarEstado(codigo, 'confirmado')).status).toBe(200);
    expect((await cambiarEstado(codigo, 'pagado')).status).toBe(200);
    const vendida = await Product.findById(prenda._id);
    expect(vendida.estado_stock).toBe('vendida');
    expect(vendida.fecha_venta).toBeInstanceOf(Date);
    expect(vendida.reservado_orden).toBeNull();

    expect((await cambiarEstado(codigo, 'entregado')).status).toBe(200);
    expect((await cambiarEstado(codigo, 'cancelado')).status).toBe(409);
    const pedido = await Order.findOne({ codigo_orden: codigo });
    expect(pedido.historial_estados.map((cambio) => cambio.estado)).toEqual(
      expect.arrayContaining(['confirmado', 'pagado', 'entregado']),
    );
  });

  it('cancelar un pedido viejo no libera una prenda que fue re-reservada por un pedido nuevo', async () => {
    const prenda = await Product.create({
      titulo: 'Camisa Seda 70s',
      sku: `VTZ-SEDA-${Date.now()}`,
      slug: `camisa-seda-${Date.now()}`,
      estilo_id: estilo._id,
      coleccion_id: coleccion._id,
      tipo_id: tipo._id,
      precio: 80,
      estado_stock: 'disponible',
      estado_publicacion: 'publicada',
      fecha_publicacion: new Date(),
    });

    const ordenViejaRes = await request(app)
      .post('/api/pedidos')
      .set('Idempotency-Key', `idem-old-${Date.now()}`)
      .send({
        ids: [prenda._id.toString()],
        nombre: 'Cliente Viejo',
        telefono: '59170009900',
        consentimiento: { aceptado: true },
      });
    const codigoViejo = ordenViejaRes.body.pedido.codigo_orden;

    // Supongamos que la reserva expiró y un cliente nuevo reservó la prenda
    const nuevoOrdenId = new mongoose.Types.ObjectId();
    await Product.updateOne(
      { _id: prenda._id },
      { $set: { reservado_orden: nuevoOrdenId, estado_stock: 'reservada' } },
    );

    // Cancelar el pedido viejo
    const resCancelar = await request(app)
      .patch(`/api/admin/pedidos/${codigoViejo}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ estado: 'cancelado' });

    expect(resCancelar.status).toBe(200);

    // La prenda NO debe quedar liberada porque su dueño actual es nuevoOrdenId
    const prendaActualizada = await Product.findById(prenda._id);
    expect(prendaActualizada.estado_stock).toBe('reservada');
    expect(prendaActualizada.reservado_orden.toString()).toBe(nuevoOrdenId.toString());
  });
});

describe('Issue #52: Reportes con mediana y sell_through sobre publicadas (P1)', () => {
  let estilo;
  let coleccion;
  let tipo;

  beforeEach(async () => {
    estilo = await Style.create({ nombre: 'Estilo Reportes', slug: `est-rep-${Date.now()}` });
    coleccion = await Coleccion.create({ nombre: 'Col Reportes', estilo_id: estilo._id, slug: `col-rep-${Date.now()}` });
    tipo = await GarmentType.create({ nombre: 'Buzo', slug: `tipo-rep-${Date.now()}` });
  });

  it('dias_hasta_venta calcula la MEDIANA exacta sobre un conjunto controlado de prendas vendidas', async () => {
    const ahora = new Date();
    const d10Atras = new Date(ahora.getTime() - 10 * 86400000);
    const d8Atras = new Date(ahora.getTime() - 8 * 86400000);
    const d5Atras = new Date(ahora.getTime() - 5 * 86400000);
    const d2Atras = new Date(ahora.getTime() - 2 * 86400000);

    // 3 prendas: días hasta venta = 2, 5, 8 (mediana = 5)
    await Product.create([
      {
        titulo: 'Prenda 2 dias',
        sku: `VTZ-M1-${Date.now()}`,
        slug: `m1-${Date.now()}`,
        estilo_id: estilo._id,
        coleccion_id: coleccion._id,
        tipo_id: tipo._id,
        precio: 40,
        estado_stock: 'vendida',
        estado_publicacion: 'publicada',
        fecha_publicacion: d10Atras,
        fecha_venta: d8Atras, // 2 días
      },
      {
        titulo: 'Prenda 5 dias',
        sku: `VTZ-M2-${Date.now()}`,
        slug: `m2-${Date.now()}`,
        estilo_id: estilo._id,
        coleccion_id: coleccion._id,
        tipo_id: tipo._id,
        precio: 50,
        estado_stock: 'vendida',
        estado_publicacion: 'publicada',
        fecha_publicacion: d10Atras,
        fecha_venta: d5Atras, // 5 días
      },
      {
        titulo: 'Prenda 8 dias',
        sku: `VTZ-M3-${Date.now()}`,
        slug: `m3-${Date.now()}`,
        estilo_id: estilo._id,
        coleccion_id: coleccion._id,
        tipo_id: tipo._id,
        precio: 60,
        estado_stock: 'vendida',
        estado_publicacion: 'publicada',
        fecha_publicacion: d10Atras,
        fecha_venta: d2Atras, // 8 días
      },
    ]);

    const resultado = await ReporteService.generar('dias_hasta_venta', { estilo: estilo._id.toString() });
    expect(resultado).toBeInstanceOf(Array);
    const grupo = resultado.find((r) => r.estilo_nombre === 'Estilo Reportes');
    expect(grupo).toBeDefined();
    expect(grupo.mediana_dias).toBe(5);
  });

  it('sell_through calcula vendidas solo sobre prendas efectivamente publicadas (excluye borradores y programadas)', async () => {
    const ahora = new Date();
    // 2 publicadas (1 vendida, 1 disponible) -> 50% sell-through
    // 1 borrador y 1 programada no deben contar en el denominador de publicadas
    await Product.create([
      {
        titulo: 'Publicada Vendida',
        sku: `VTZ-ST1-${Date.now()}`,
        slug: `st1-${Date.now()}`,
        estilo_id: estilo._id,
        coleccion_id: coleccion._id,
        tipo_id: tipo._id,
        precio: 100,
        estado_stock: 'vendida',
        estado_publicacion: 'publicada',
        fecha_publicacion: ahora,
        fecha_venta: ahora,
      },
      {
        titulo: 'Publicada Disponible',
        sku: `VTZ-ST2-${Date.now()}`,
        slug: `st2-${Date.now()}`,
        estilo_id: estilo._id,
        coleccion_id: coleccion._id,
        tipo_id: tipo._id,
        precio: 100,
        estado_stock: 'disponible',
        estado_publicacion: 'publicada',
        fecha_publicacion: ahora,
      },
      {
        titulo: 'Borrador Ignorado',
        sku: `VTZ-ST3-${Date.now()}`,
        slug: `st3-${Date.now()}`,
        estilo_id: estilo._id,
        coleccion_id: coleccion._id,
        tipo_id: tipo._id,
        precio: 100,
        estado_stock: 'disponible',
        estado_publicacion: 'borrador',
      },
      {
        titulo: 'Programada Ignorada',
        sku: `VTZ-ST4-${Date.now()}`,
        slug: `st4-${Date.now()}`,
        estilo_id: estilo._id,
        coleccion_id: coleccion._id,
        tipo_id: tipo._id,
        precio: 100,
        estado_stock: 'disponible',
        estado_publicacion: 'programada',
        publicar_en: new Date(ahora.getTime() + 86400000),
      },
    ]);

    const resultado = await ReporteService.generar('sell_through', { coleccion: coleccion._id.toString() });
    const colRep = resultado.find((r) => r.coleccion_id.toString() === coleccion._id.toString());
    expect(colRep).toBeDefined();
    expect(colRep.publicadas).toBe(2);
    expect(colRep.vendidas).toBe(1);
    expect(colRep.sell_through_porcentaje).toBe(50);
  });
});

describe('Issue #52: Validación Zod y asignación masiva protegida (P1)', () => {
  it('rechaza entradas malformadas en creación de pedidos con formato de error del TRD', async () => {
    const res = await request(app)
      .post('/api/pedidos')
      .set('Idempotency-Key', 'key-test-val')
      .send({
        ids: ['id-invalido-no-objectid'],
        nombre: '',
        telefono: '12',
      });

    expect(res.status).toBe(422);
    expect(res.body).toHaveProperty('error');
    expect(res.body.error).toHaveProperty('codigo');
    expect(res.body.error).toHaveProperty('mensaje');
  });

  it('evita la asignación masiva de campos no autorizados al editar productos', async () => {
    const estilo = await Style.create({ nombre: 'Estilo Masivo', slug: `est-mas-${Date.now()}` });
    const col = await Coleccion.create({ nombre: 'Col Masivo', estilo_id: estilo._id, slug: `col-mas-${Date.now()}` });
    const tipo = await GarmentType.create({ nombre: 'Pantalon', slug: `pant-${Date.now()}` });

    const prenda = await Product.create({
      titulo: 'Jean Original',
      sku: `VTZ-JEAN-${Date.now()}`,
      slug: `jean-${Date.now()}`,
      estilo_id: estilo._id,
      coleccion_id: col._id,
      tipo_id: tipo._id,
      precio: 120,
      costo: 40,
      estado_stock: 'disponible',
      estado_publicacion: 'publicada',
      fecha_publicacion: new Date(),
    });

    // Un curador intenta inyectar estado_stock y costo
    const res = await request(app)
      .patch(`/api/admin/productos/${prenda._id}`)
      .set('Authorization', `Bearer ${curadorToken}`)
      .send({
        titulo: 'Jean Modificado',
        estado_stock: 'vendida',
        costo: 999,
        sku: 'VTZ-HACKEADO',
      });

    expect(res.status).toBe(200);
    const prendaDb = await Product.findById(prenda._id).select('+costo');
    expect(prendaDb.titulo).toBe('Jean Modificado');
    expect(prendaDb.estado_stock).toBe('disponible'); // No cambió a vendida
    expect(prendaDb.sku).not.toBe('VTZ-HACKEADO'); // No cambió el SKU
    expect(prendaDb.costo).toBe(40); // No alteró el costo
  });
});

describe('Issue #52: Controles de Cloudinary EXIF y fallos en documentos (P1)', () => {
  it('stripExif elimina el segmento APP1 (EXIF) de un buffer JPEG', () => {
    // Simulamos un buffer JPEG con SOI (FF D8) + APP1 (FF E1 [len 00 08] [payload EXIF]) + DQT (FF DB ...)
    const exifPayload = Buffer.from('Exif\0\0');
    const app1Len = Buffer.alloc(2);
    app1Len.writeUInt16BE(2 + exifPayload.length);

    const jpegConExif = Buffer.concat([
      Buffer.from([0xff, 0xd8]), // SOI
      Buffer.from([0xff, 0xe1]), // APP1 marker
      app1Len,
      exifPayload,
      Buffer.from([0xff, 0xdb, 0x00, 0x04, 0x01, 0x02]), // DQT segment
      Buffer.from([0xff, 0xd9]), // EOI
    ]);

    const limpio = stripExif(jpegConExif);
    expect(limpio.includes(Buffer.from([0xff, 0xe1]))).toBe(false);
    expect(limpio[0]).toBe(0xff);
    expect(limpio[1]).toBe(0xd8);
  });

  it('DELETE /api/admin/documentos/:id responde 502 y conserva el registro si Cloudinary falla', async () => {
    const adminUser = await User.findOne({ rol: 'admin' });
    const doc = await BusinessDocument.create({
      tipo: 'factura',
      cloudinary_public_id: 'documents/fake-fail-doc',
      resource_type: 'image',
      nombre_original: 'factura.pdf',
      tamano: 1024,
      monto: 250,
      categoria: 'insumos',
      fecha_documento: new Date(),
      subido_por: adminUser._id,
    });

    // Simulamos fallo en Cloudinary uploader.destroy
    const spyDestroy = vi.spyOn(cloudinary.uploader, 'destroy').mockRejectedValueOnce(
      new Error('Cloudinary API Timeout 500'),
    );

    const res = await request(app)
      .delete(`/api/admin/documentos/${doc._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(502);
    expect(res.body.error.codigo).toBe('SERVICIO_EXTERNO_FALLO');

    // El documento local DEBE seguir existiendo en la base de datos para reintento
    const docAunExiste = await BusinessDocument.findById(doc._id);
    expect(docAunExiste).not.toBeNull();

    spyDestroy.mockRestore();
  });
});

describe('Issue #52: Jobs confiables e integración de IA (P1)', () => {
  it('acquireLock previene la ejecución duplicada concurrente del mismo job', async () => {
    const jobName = `job-test-${Date.now()}`;
    const primeraInstancia = await acquireLock(jobName, 30000);
    expect(primeraInstancia).toBe(true);

    // Segunda instancia simultánea intenta tomar el mismo lock
    const segundaInstancia = await acquireLock(jobName, 30000);
    expect(segundaInstancia).toBe(false);
  });
});
