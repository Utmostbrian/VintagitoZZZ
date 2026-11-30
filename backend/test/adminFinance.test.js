import { Writable } from 'node:stream';
import {
  hashPassword,
  MAX_DOCUMENT_CATEGORY_LENGTH,
  Order,
  Product,
  BusinessDocument,
  DASHBOARD_PERIOD_MESSAGE,
  Customer,
  Style,
  Coleccion,
  GarmentType,
  User,
} from '@vintagitozzz/database';
import { startMemoryDb } from '@vintagitozzz/database/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import app from '../src/app.js';
import AsistenteService from '../src/services/AsistenteService.js';
import cloudinary from '../src/config/cloudinary.js';
import { signAccessToken } from '../src/utils/jwt.js';
import { assertStrongPassword } from '../src/utils/passwordPolicy.js';

let memoryDb;
let adminToken;
let curatorToken;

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
        public_id: `${options.folder || 'documents'}/${options.public_id || 'test-doc'}`,
        resource_type: options.resource_type || 'image',
      });
      done();
    },
  });
  return stream;
});

beforeAll(async () => {
  memoryDb = await startMemoryDb();

  const passwordHash = await hashPassword('ClaveAdmin123');
  const adminUser = await User.create({
    email: 'admin-finance@vintagitozzz.test',
    nombre: 'Admin Finanzas',
    rol: 'admin',
    password_hash: passwordHash,
    telefono: '59170000011',
  });
  adminToken = signAccessToken({ id: adminUser.id, email: adminUser.email, rol: adminUser.rol });

  const curatorUser = await User.create({
    email: 'curator-finance@vintagitozzz.test',
    nombre: 'Curador Finanzas',
    rol: 'curador',
    password_hash: passwordHash,
    telefono: '59170000012',
  });
  curatorToken = signAccessToken({ id: curatorUser.id, email: curatorUser.email, rol: curatorUser.rol });

  const style = await Style.create({ nombre: 'Streetwear 90s', slug: 'streetwear-90s', orden: 1 });
  const coleccion = await Coleccion.create({ nombre: 'Invierno', slug: 'invierno', estilo_id: style._id, orden: 1 });
  const tipo = await GarmentType.create({ nombre: 'Poleras', slug: 'poleras', orden: 1 });

  // Crear productos para catálogo y dashboard
  await Product.create([
    {
      sku: 'VTZ-0001',
      slug: 'polera-vintage-1',
      titulo: 'Polera Vintage 1',
      precio: 100,
      costo: 40,
      estilo_id: style._id,
      coleccion_id: coleccion._id,
      tipo_id: tipo._id,
      estado_stock: 'disponible',
      estado_publicacion: 'publicada',
      fecha_publicacion: new Date('2026-10-01T00:00:00.000Z'),
    },
    {
      sku: 'VTZ-0002',
      slug: 'polera-vintage-2',
      titulo: 'Polera Vintage 2',
      precio: 80,
      costo: 30,
      estilo_id: style._id,
      coleccion_id: coleccion._id,
      tipo_id: tipo._id,
      estado_stock: 'vendida',
      estado_publicacion: 'publicada',
      fecha_publicacion: new Date('2026-10-01T00:00:00.000Z'),
      fecha_venta: new Date('2026-10-15T00:00:00.000Z'),
    },
  ]);

  // Crear pedidos
  await Order.create([
    {
      codigo_orden: 'ORD-2026-101',
      items: [
        {
          titulo: 'Polera Vintage 2',
          sku: 'VTZ-0002',
          precio_unitario: 80,
          costo_unitario: 30,
        },
      ],
      total: 80,
      estado_flujo: 'pagado',
      fecha_pago: new Date('2026-10-15T12:00:00.000Z'),
      origen: 'web',
    },
  ]);

  // Crear cliente
  await Customer.create({
    nombre: 'Cliente Prueba',
    telefono: '59178888888',
    consentimiento: {
      aceptado: true,
      fecha: new Date(),
      version_aviso: '1.0',
    },
    segmento: 'recurrente',
  });
});

afterAll(async () => {
  await memoryDb.stop();
});

describe('Política de contraseñas única (TRD v1.4.1)', () => {
  it('acepta una contraseña de 12 caracteres con mayúscula y minúscula', () => {
    expect(() => assertStrongPassword('Abcdefgh1234')).not.toThrow();
  });

  it('rechaza una contraseña de 11 caracteres con 422 CLAVE_DEBIL', () => {
    expect(() => assertStrongPassword('Abcdefgh123')).toThrowError(/al menos 12 caracteres/);
  });

  it('rechaza contraseñas sin mayúscula o sin minúscula', () => {
    expect(() => assertStrongPassword('abcdefghij12')).toThrowError(/al menos 12 caracteres/);
    expect(() => assertStrongPassword('ABCDEFGHIJ12')).toThrowError(/al menos 12 caracteres/);
  });
});

describe('Documentos: POST /api/admin/documentos con monto y categoría', () => {
  it('recibe archivo en campo "archivo" y guarda monto y categoría', async () => {
    const res = await request(app)
      .post('/api/admin/documentos')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('tipo', 'recibo_compra')
      .field('monto', '150.50')
      .field('categoria', 'Transporte')
      .field('fecha_documento', '2026-10-20T10:00:00.000Z')
      .field('notas', 'Envío de mercadería')
      .attach('archivo', PNG_BUFFER, 'recibo.png');

    expect(res.status).toBe(201);
    expect(res.body.monto).toBe(150.5);
    expect(res.body.categoria).toBe('Transporte');

    const enBd = await BusinessDocument.findById(res.body._id);
    expect(enBd.monto).toBe(150.5);
    expect(enBd.categoria).toBe('Transporte');
  });

  it('rechaza monto menor o igual a cero con 422', async () => {
    const res = await request(app)
      .post('/api/admin/documentos')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('tipo', 'recibo_compra')
      .field('monto', '0')
      .field('categoria', 'Transporte')
      .attach('archivo', PNG_BUFFER, 'recibo.png');

    expect(res.status).toBe(422);
    expect(res.body.error.codigo).toBe('DATOS_INVALIDOS');
  });

  it('rechaza una categoría más larga que el límite del modelo con 422', async () => {
    const res = await request(app)
      .post('/api/admin/documentos')
      .set('Authorization', `Bearer ${adminToken}`)
      .field('tipo', 'recibo_compra')
      .field('monto', '10')
      .field('categoria', 'x'.repeat(MAX_DOCUMENT_CATEGORY_LENGTH + 1))
      .attach('archivo', PNG_BUFFER, 'recibo.png');

    expect(res.status).toBe(422);
    expect(res.body.error.mensaje).toBe(`La categoría admite hasta ${MAX_DOCUMENT_CATEGORY_LENGTH} caracteres`);
  });
});

describe('Reportes: GET /api/admin/reportes/:tipo', () => {
  it('responde 404 con un tipo de reporte desconocido', async () => {
    const res = await request(app)
      .get('/api/admin/reportes/tipo_invalido')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(404);
    expect(res.body.error.codigo).toBe('NO_ENCONTRADO');
  });

  it('responde 422 si falta desde o hasta en finanzas', async () => {
    const res = await request(app)
      .get('/api/admin/reportes/finanzas')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(422);
  });

  it('calcula KPIs, serie semanal y gastos de finanzas', async () => {
    const res = await request(app)
      .get('/api/admin/reportes/finanzas?desde=2026-10-01&hasta=2026-10-31')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.titulo).toBe('Finanzas');
    expect(res.body.kpis.ingresos.valor).toBe(80);
    expect(res.body.kpis.gastos.valor).toBe(150.5);
    expect(res.body.kpis.ganancia_neta.valor).toBe(-70.5);
    expect(res.body.gastos_por_categoria).toEqual([{ categoria: 'Transporte', monto: 150.5 }]);
    expect(Array.isArray(res.body.serie)).toBe(true);
    expect(Array.isArray(res.body.filas)).toBe(true);
    expect(Array.isArray(res.body.resumen)).toBe(true);
  });

  it('exporta CSV de finanzas con BOM UTF-8 y separador ";" y nombre adecuado', async () => {
    const res = await request(app)
      .get('/api/admin/reportes/finanzas?desde=2026-10-01&hasta=2026-10-31&formato=csv')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('text/csv; charset=utf-8');
    expect(res.headers['content-disposition']).toContain('attachment; filename="finanzas-2026-10-01_2026-10-31.csv"');
    expect(res.text.startsWith('\uFEFF')).toBe(true);
    expect(res.text).toContain('Transporte');
  });
});

describe('Importador CSV de ventas: POST /api/admin/importar/ventas', () => {
  it('importa ventas sin cliente_id, product_id ni sku, y sin idempotency_key', async () => {
    const csvContent = 'fecha;prenda;precio;costo\n2026-09-10;Camisa Levis 90s;120;50\n2026-09-12;Casaca Cuero;250;100';

    const res = await request(app)
      .post('/api/admin/importar/ventas')
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('archivo', Buffer.from(csvContent, 'utf-8'), 'ventas.csv');

    expect(res.status).toBe(200);
    expect(res.body.importadas).toBe(2);
    expect(res.body.fallidas).toEqual([]);

    const imported = await Order.find({ origen: 'importado' }).lean();
    expect(imported).toHaveLength(2);
    for (const order of imported) {
      expect(order.cliente_id).toBeNull();
      expect(order.items[0].product_id).toBeNull();
      expect(order.items[0].sku).toBeNull();
      expect(order.idempotency_key).toBeUndefined();
    }
  });
});

describe('Dashboard: GET /api/admin/dashboard', () => {
  it('responde 422 si el periodo no es válido', async () => {
    const res = await request(app)
      .get('/api/admin/dashboard?desde=ayer&hasta=2026-11-22')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(422);
    expect(res.body.error).toMatchObject({ codigo: 'DATOS_INVALIDOS', mensaje: DASHBOARD_PERIOD_MESSAGE });
  });

  it('calcula los tres KPI, ventas semanales e inventario con periodo válido', async () => {
    const res = await request(app)
      .get('/api/admin/dashboard?desde=2026-10-01T00:00:00.000Z&hasta=2026-10-31T00:00:00.000Z')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('periodo');
    expect(res.body).not.toHaveProperty('periodo_anterior');
    expect(Object.keys(res.body.kpis)).toEqual(['ventas_totales', 'promedio_periodo', 'mejor_periodo']);
    expect(res.body.kpis.promedio_periodo.cantidad).toBe(res.body.ventas_semanales.length);
    expect(Array.isArray(res.body.ventas_semanales)).toBe(true);
    expect(res.body.inventario).toHaveProperty('disponibles');
  });

  it('rechaza al curador con 403', async () => {
    const res = await request(app)
      .get('/api/admin/dashboard?desde=2026-10-01T00:00:00.000Z&hasta=2026-10-31T00:00:00.000Z')
      .set('Authorization', `Bearer ${curatorToken}`);

    expect(res.status).toBe(403);
  });
});

describe('Asistente: POST /api/admin/asistente', () => {
  it('rechaza mensaje vacío con 422', async () => {
    const res = await request(app)
      .post('/api/admin/asistente')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ mensaje: '   ' });

    expect(res.status).toBe(422);
    expect(res.body.error.codigo).toBe('DATOS_INVALIDOS');
  });

  it('responde 503 IA_NO_DISPONIBLE si FEATURE_ASISTENTE está desactivado', async () => {
    AsistenteService.setActivo(false);
    const res = await request(app)
      .post('/api/admin/asistente')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ mensaje: '¿Cuánto vendí?' });

    expect(res.status).toBe(503);
    expect(res.body.error.codigo).toBe('IA_NO_DISPONIBLE');
  });

  it('con FEATURE_ASISTENTE activo, responde con el catálogo cerrado del frontend', async () => {
    AsistenteService.setActivo(true);

    // Consulta de inventario
    const resStock = await request(app)
      .post('/api/admin/asistente')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ mensaje: '¿Cómo está el stock de la tienda?' });

    expect(resStock.status).toBe(200);
    expect(resStock.body.consulta).toBe('inventario_estado');
    expect(resStock.body.texto).toBeTruthy();
    expect(resStock.body.tabla.columnas.map((c) => c.etiqueta)).toEqual(['Estado', 'Prendas']);

    // Consulta de datos personales rechazada con consultas disponibles (RNF-07)
    const resPriv = await request(app)
      .post('/api/admin/asistente')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ mensaje: 'Dame el teléfono de Cliente Prueba' });

    expect(resPriv.status).toBe(200);
    expect(resPriv.body.consulta).toBeNull();
    expect(resPriv.body.consultas_disponibles).toHaveLength(11);
    expect(JSON.stringify(resPriv.body)).not.toContain('59178888888');

    // Consulta fuera del catálogo
    const resFuera = await request(app)
      .post('/api/admin/asistente')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ mensaje: '¿Qué clima hará mañana?' });

    expect(resFuera.status).toBe(200);
    expect(resFuera.body.consulta).toBeNull();
    expect(resFuera.body.consultas_disponibles).toHaveLength(11);

    AsistenteService.setActivo(undefined);
  });
});
