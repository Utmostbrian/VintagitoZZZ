import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { Coleccion, Forecast, GarmentType, Order, Product, Style, User, hashPassword } from '@vintagitozzz/database';
import { startMemoryDb } from '@vintagitozzz/database/testing';
import { aiEnv, startFakeAiService } from './fakeAiService.js';

const NOW = new Date('2026-11-25T15:00:00.000Z');

let memoryDb;
let fakeAi;
let app;
let buildForecastDataset;
let PrediccionService;
let entrenarPrediccion;
let adminToken;
let taxonomy;

const createProduct = (fields) => Product.create({
  slug: fields.sku.toLowerCase(),
  titulo: `Prenda ${fields.sku}`,
  coleccion_id: taxonomy.coleccion._id,
  estilo_id: taxonomy.estiloA._id,
  tipo_id: taxonomy.tipo._id,
  estado_publicacion: 'publicada',
  ...fields,
});

const createOrder = (fields) => Order.create({
  codigo_orden: `VZ-${Math.random().toString(36).slice(2, 10)}`,
  total: 0,
  estado_flujo: 'pagado',
  ...fields,
});

const soldItem = (product) => ({
  product_id: product._id, titulo: product.titulo, sku: product.sku, precio_unitario: product.precio,
});

async function seedSales() {
  const p1 = await createProduct({
    sku: 'WEB-1', precio: 100, fecha_publicacion: new Date('2026-11-03T12:00:00Z'), fecha_venta: new Date('2026-11-11T12:00:00Z'),
    estado_stock: 'vendida',
  });
  const p2 = await createProduct({ sku: 'WEB-2', precio: 200, fecha_publicacion: new Date('2026-11-04T12:00:00Z') });
  await createProduct({ sku: 'IMP-1', precio: 300, fecha_publicacion: new Date('2026-11-10T12:00:00Z') });
  const p4 = await createProduct({
    sku: 'WEB-4', precio: 80, estilo_id: taxonomy.estiloB._id, fecha_publicacion: new Date('2026-11-16T10:00:00Z'),
    fecha_venta: new Date('2026-11-17T10:00:00Z'), estado_stock: 'vendida',
  });

  await createOrder({ items: [soldItem(p1)], fecha_pago: new Date('2026-11-11T12:00:00Z') });
  await createOrder({
    origen: 'importado',
    items: [{ product_id: null, titulo: 'Importada', sku: 'imp-1', precio_unitario: 300 }],
    fecha_pago: new Date('2026-11-18T12:00:00Z'),
  });
  await createOrder({ estado_flujo: 'entregado', items: [soldItem(p4)], fecha_pago: new Date('2026-11-17T10:00:00Z') });
  await createOrder({ estado_flujo: 'pendiente', items: [soldItem(p2)] });
  await createOrder({ items: [soldItem(p2)], fecha_pago: new Date('2026-11-24T12:00:00Z') });
}

const forecastResponse = (rows) => ({
  origen: 'promedio_movil',
  semanas_usadas: 3,
  mae_modelo: null,
  mae_referencia: 0.5,
  predicciones: rows.map((row) => ({
    estilo_id: row.estilo_id, tipo_id: row.tipo_id, semana: '2026-11-23', esperado: 1.5, minimo: 0, maximo: 3,
  })),
});

beforeAll(async () => {
  memoryDb = await startMemoryDb();
  fakeAi = await startFakeAiService();
  // La configuración se lee al importar: vitest aísla los módulos por archivo de test.
  Object.assign(process.env, aiEnv(fakeAi.url));
  ({ buildForecastDataset } = await import('../src/services/forecastDataset.js'));
  ({ default: PrediccionService } = await import('../src/services/PrediccionService.js'));
  ({ entrenarPrediccion } = await import('../src/jobs/prediccionJob.js'));
  ({ default: app } = await import('../src/app.js'));
  const { signAccessToken } = await import('../src/utils/jwt.js');

  const admin = await User.create({
    nombre: 'Admin Prediccion', email: 'admin.prediccion@example.test', password_hash: await hashPassword('Password123'),
    rol: 'admin', activo: true,
  });
  adminToken = signAccessToken({ id: admin.id, email: admin.email, rol: admin.rol });
});

afterAll(async () => {
  await fakeAi?.stop();
  await memoryDb?.stop();
});

beforeEach(async () => {
  fakeAi.reset();
  await Promise.all([Product.deleteMany({}), Order.deleteMany({}), Forecast.deleteMany({})]);
  await Promise.all([Style.deleteMany({}), GarmentType.deleteMany({}), Coleccion.deleteMany({})]);
  const [estiloA, estiloB, tipo] = await Promise.all([
    Style.create({ nombre: 'Estilo A', slug: 'estilo-a' }),
    Style.create({ nombre: 'Estilo B', slug: 'estilo-b' }),
    GarmentType.create({ nombre: 'Chaqueta', slug: 'chaqueta' }),
  ]);
  const coleccion = await Coleccion.create({ nombre: 'Coleccion', slug: 'coleccion', estilo_id: estiloA._id });
  taxonomy = { estiloA, estiloB, tipo, coleccion };
});

afterEach(() => vi.useRealTimers());

describe('buildForecastDataset', () => {
  it('arma una fila por semana, estilo y tipo con ventas web e importadas de semanas completas', async () => {
    await seedSales();

    const rows = await buildForecastDataset(NOW);

    const tipoId = String(taxonomy.tipo._id);
    const rowsA = rows.filter((row) => row.estilo_id === String(taxonomy.estiloA._id));
    expect(rowsA).toEqual([
      {
        semana: '2026-11-02', estilo_id: String(taxonomy.estiloA._id), tipo_id: tipoId, vendidas: 0, disponibles_inicio: 0,
        publicadas: 2, precio_mediano: 150, dias_hasta_venta_mediana: null, mes: 11,
      },
      {
        semana: '2026-11-09', estilo_id: String(taxonomy.estiloA._id), tipo_id: tipoId, vendidas: 1, disponibles_inicio: 2,
        publicadas: 1, precio_mediano: 200, dias_hasta_venta_mediana: 8, mes: 11,
      },
      {
        semana: '2026-11-16', estilo_id: String(taxonomy.estiloA._id), tipo_id: tipoId, vendidas: 1, disponibles_inicio: 2,
        publicadas: 0, precio_mediano: 250, dias_hasta_venta_mediana: 8, mes: 11,
      },
    ]);
  });

  it('completa con ceros las semanas sin movimiento y deja en null las medianas sin dato', async () => {
    await seedSales();

    const rows = await buildForecastDataset(NOW);

    const rowsB = rows.filter((row) => row.estilo_id === String(taxonomy.estiloB._id));
    const summary = rowsB.map((row) => [
      row.semana, row.vendidas, row.publicadas, row.precio_mediano, row.dias_hasta_venta_mediana,
    ]);
    expect(summary).toEqual([
      ['2026-11-02', 0, 0, null, null],
      ['2026-11-09', 0, 0, null, null],
      ['2026-11-16', 1, 1, 80, 1],
    ]);
  });

  it('saca del stock la prenda vendida por importación desde la semana siguiente a la venta', async () => {
    await createProduct({ sku: 'SYN-IMP-1', precio: 300, fecha_publicacion: new Date('2026-10-05T12:00:00Z') });
    await createOrder({
      origen: 'importado',
      items: [{ product_id: null, titulo: 'Importada', sku: 'syn-imp-1', precio_unitario: 300 }],
      fecha_pago: new Date('2026-10-14T12:00:00Z'),
    });

    const rows = await buildForecastDataset(NOW);

    const summary = rows.map((row) => [
      row.semana, row.vendidas, row.disponibles_inicio, row.publicadas,
      row.precio_mediano, row.dias_hasta_venta_mediana,
    ]);
    const emptyWeeks = ['2026-10-19', '2026-10-26', '2026-11-02', '2026-11-09', '2026-11-16'];
    expect(summary).toEqual([
      ['2026-10-05', 0, 0, 1, 300, null],
      ['2026-10-12', 1, 1, 0, 300, 9],
      ...emptyWeeks.map((week) => [week, 0, 0, 0, null, null]),
    ]);
  });

  it('deja sin dato los días hasta la venta cuando la venta importada es anterior a la publicación', async () => {
    await createProduct({ sku: 'SYN-HIST-1', precio: 100, fecha_publicacion: new Date('2026-10-12T12:00:00Z') });
    await createOrder({
      origen: 'importado',
      items: [{ product_id: null, titulo: 'Importada', sku: 'syn-hist-1', precio_unitario: 100 }],
      fecha_pago: new Date('2026-09-15T12:00:00Z'),
    });

    const rows = await buildForecastDataset(NOW);

    const saleWeek = rows.find((row) => row.semana === '2026-09-14');
    expect(saleWeek).toMatchObject({ vendidas: 1, dias_hasta_venta_mediana: null });
    expect(rows.filter((row) => row.dias_hasta_venta_mediana < 0)).toEqual([]);
  });

  it('calcula la mediana de días solo con las ventas posteriores a la publicación', async () => {
    await createProduct({ sku: 'SYN-HIST-1', precio: 100, fecha_publicacion: new Date('2026-10-12T12:00:00Z') });
    const onTime = await createProduct({ sku: 'SYN-WEB-1', precio: 100, fecha_publicacion: new Date('2026-09-07T12:00:00Z') });
    await createOrder({
      origen: 'importado',
      items: [{ product_id: null, titulo: 'Importada', sku: 'syn-hist-1', precio_unitario: 100 }],
      fecha_pago: new Date('2026-09-15T12:00:00Z'),
    });
    await createOrder({ items: [soldItem(onTime)], fecha_pago: new Date('2026-09-16T12:00:00Z') });

    const rows = await buildForecastDataset(NOW);

    const saleWeek = rows.find((row) => row.semana === '2026-09-14');
    expect(saleWeek).toMatchObject({ vendidas: 2, dias_hasta_venta_mediana: 9 });
  });

  it('no incluye semanas anteriores a la ventana de historial configurada', async () => {
    await createProduct({ sku: 'OLD-1', precio: 50, fecha_publicacion: new Date('2020-01-06T12:00:00Z') });

    const rows = await buildForecastDataset(NOW);

    expect(rows).toHaveLength(52);
    expect(rows[0].semana).toBe('2025-11-24');
    expect(rows.at(-1).semana).toBe('2026-11-16');
  });
});

describe('PrediccionService.entrenar', () => {
  it('envía el dataset con el horizonte configurado y guarda la predicción devuelta', async () => {
    vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
    await seedSales();
    fakeAi.routes['/forecast'] = ({ body }) => ({ json: forecastResponse(body.filas.filter((row) => row.semana === '2026-11-16')) });

    const forecast = await PrediccionService.entrenar({ requestId: 'req-forecast' });

    const [sent] = fakeAi.requests;
    expect(sent.body.horizonte_semanas).toBe(4);
    expect(sent.body.filas).toHaveLength(6);
    expect(sent.headers['x-request-id']).toBe('req-forecast');
    expect(forecast.origen).toBe('promedio_movil');
    expect(forecast.predicciones).toHaveLength(2);
    const saved = await Forecast.findOne().lean();
    expect(String(saved.predicciones[0].estilo_id)).toBe(String(taxonomy.estiloA._id));
    expect(saved.predicciones[0].semana.toISOString()).toBe('2026-11-23T00:00:00.000Z');
  });

  it('responde 503 IA_NO_DISPONIBLE y no guarda nada si el servicio rechaza la petición', async () => {
    await seedSales();
    fakeAi.routes['/forecast'] = () => ({ status: 401 });

    await expect(PrediccionService.entrenar()).rejects.toMatchObject({ status: 503, code: 'IA_NO_DISPONIBLE' });
    expect(await Forecast.countDocuments()).toBe(0);
  });

  it('responde 503 si la respuesta del servicio no cumple el contrato', async () => {
    await seedSales();
    fakeAi.routes['/forecast'] = () => ({ json: { origen: 'otro', predicciones: [] } });

    await expect(PrediccionService.entrenar()).rejects.toMatchObject({ status: 503, details: { motivo: 'respuesta_invalida' } });
    expect(await Forecast.countDocuments()).toBe(0);
  });

  it('responde 422 sin llamar al servicio si todavía no hay datos para entrenar', async () => {
    await expect(PrediccionService.entrenar()).rejects.toMatchObject({ status: 422 });
    expect(fakeAi.requests).toHaveLength(0);
  });
});

describe('POST /api/admin/predicciones/entrenar', () => {
  it('responde 202 con la predicción guardada', async () => {
    await seedSales();
    fakeAi.routes['/forecast'] = () => ({ json: forecastResponse([]) });

    const res = await request(app).post('/api/admin/predicciones/entrenar').set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(202);
    expect(res.body.origen).toBe('promedio_movil');
    expect(fakeAi.requests[0].headers['x-request-id']).toBe(res.headers['x-request-id']);
  });
});

describe('job entrenarPrediccion', () => {
  it('entrena con el servicio de IA y deja la predicción en forecasts', async () => {
    await seedSales();
    fakeAi.routes['/forecast'] = () => ({ json: forecastResponse([]) });

    await entrenarPrediccion();

    expect(await Forecast.countDocuments()).toBe(1);
  });
});
