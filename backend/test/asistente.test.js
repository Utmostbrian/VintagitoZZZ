import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Coleccion, Customer, Forecast, GarmentType, Order, Product, Style } from '@vintagitozzz/database';
import { startMemoryDb } from '@vintagitozzz/database/testing';
import { AI_TEST_TOKEN, aiEnv, startFakeAiService } from './fakeAiService.js';
import { TEST_ENV } from './setupEnv.js';

const CUSTOMER_PHONE = '59170000001';
// XTS no tiene símbolo: Intl usa el código, así que el sufijo de los montos en los tests es «xts».
const price = (amount) => `${amount}${TEST_ENV.CURRENCY_CODE.toLowerCase()}`;

let memoryDb;
let fakeAi;
let AsistenteService;

const planRequests = () => fakeAi.requests.filter(({ path }) => path === '/assistant/plan');
const answerRequests = () => fakeAi.requests.filter(({ path }) => path === '/assistant/answer');

async function seedStore() {
  const [estilo, chaqueta, falda] = await Promise.all([
    Style.create({ nombre: 'Retro', slug: 'retro' }),
    GarmentType.create({ nombre: 'Chaqueta', slug: 'chaqueta' }),
    GarmentType.create({ nombre: 'Falda', slug: 'falda' }),
  ]);
  const coleccion = await Coleccion.create({ nombre: 'Otoño', slug: 'otono', estilo_id: estilo._id });
  const product = (sku, fields) => Product.create({
    sku, slug: sku.toLowerCase(), titulo: `Prenda ${sku}`, precio: 100, coleccion_id: coleccion._id, estilo_id: estilo._id,
    tipo_id: chaqueta._id, estado_publicacion: 'publicada', fecha_publicacion: new Date('2026-11-02T12:00:00Z'), ...fields,
  });
  const [vendida1, vendida2] = await Promise.all([
    product('CH-1', { estado_stock: 'vendida', fecha_venta: new Date('2026-11-10T12:00:00Z') }),
    product('FA-1', { estado_stock: 'vendida', tipo_id: falda._id, fecha_venta: new Date('2026-11-12T12:00:00Z') }),
    product('CH-2', { estado_stock: 'vendida', fecha_venta: new Date('2026-11-13T12:00:00Z') }),
    product('CH-3', { estado_stock: 'disponible' }),
  ]);
  const customer = await Customer.create({
    nombre: 'Cliente Privado', telefono: CUSTOMER_PHONE, segmento: 'nuevo',
    consentimiento: { aceptado: true, fecha: new Date('2026-11-01T12:00:00Z'), version_aviso: 'v1' },
  });
  await Order.create({
    codigo_orden: 'VZ-ASIS-1', cliente_id: customer._id, total: 100, estado_flujo: 'pagado', fecha_pago: new Date('2026-11-10T12:00:00Z'),
    items: [
      {
        product_id: vendida1._id, titulo: vendida1.titulo, sku: vendida1.sku, precio_unitario: 100, costo_unitario: 40,
      },
    ],
  });
  await Order.create({
    codigo_orden: 'VZ-ASIS-2', total: 100, estado_flujo: 'pendiente',
    items: [{ product_id: vendida2._id, titulo: vendida2.titulo, sku: vendida2.sku, precio_unitario: 100 }],
  });
}

beforeAll(async () => {
  memoryDb = await startMemoryDb();
  fakeAi = await startFakeAiService();
  // La configuración se lee al importar: vitest aísla los módulos por archivo de test.
  Object.assign(process.env, aiEnv(fakeAi.url));
  ({ default: AsistenteService } = await import('../src/services/AsistenteService.js'));
  await seedStore();
});

afterAll(async () => {
  await fakeAi?.stop();
  await memoryDb?.stop();
});

beforeEach(() => fakeAi.reset());

describe('AsistenteService.responder con el servicio de IA', () => {
  it('pide el plan con el catálogo cerrado, ejecuta la consulta de reportes y redacta con el servicio', async () => {
    fakeAi.routes['/assistant/plan'] = () => ({
      json: { consulta: 'ventas_periodo', parametros: { desde: '2026-11-01', hasta: '2026-11-30', agrupar: 'mes' } },
    });
    fakeAi.routes['/assistant/answer'] = () => ({ json: { texto: 'En noviembre vendiste 1 prenda.' } });

    const respuesta = await AsistenteService.responder('¿Cuánto vendí en noviembre?', { requestId: 'req-asis' });

    expect(respuesta).toMatchObject({
      texto: 'En noviembre vendiste 1 prenda.',
      consulta: 'ventas_periodo',
      periodo: { desde: '2026-11-01', hasta: '2026-11-30' },
      tabla: { filas: [['2026-11', 1, 100]] },
    });
    expect(respuesta.aviso).toBeUndefined();
    const [plan] = planRequests();
    expect(plan.headers['x-internal-token']).toBe(AI_TEST_TOKEN);
    expect(plan.headers['x-request-id']).toBe('req-asis');
    expect(plan.body.pregunta).toBe('¿Cuánto vendí en noviembre?');
    expect(plan.body.consultas).toHaveLength(11);
    expect(plan.body.consultas.find(({ nombre }) => nombre === 'ventas_periodo').parametros.properties)
      .toHaveProperty('agrupar');
    expect(answerRequests()[0].body).toMatchObject({
      consulta: 'ventas_periodo', periodo: { desde: '2026-11-01', hasta: '2026-11-30' },
      datos: { columnas: respuesta.tabla.columnas },
    });
  });

  it('manda al redactor los montos ya escritos como «100bs» y devuelve la tabla con números', async () => {
    fakeAi.routes['/assistant/plan'] = () => ({
      json: {
        consulta: 'ventas_periodo',
        parametros: { desde: '2026-11-01', hasta: '2026-11-30', agrupar: 'mes' },
        adicionales: [{ consulta: 'inventario_estado', parametros: {} }],
      },
    });
    fakeAi.routes['/assistant/answer'] = () => ({ json: { texto: 'Vendiste 100bs.' } });

    const respuesta = await AsistenteService.responder('¿Cuánto vendí en noviembre y qué tengo?');

    expect(respuesta.tabla.filas).toEqual([['2026-11', 1, 100]]);
    const [{ body }] = answerRequests();
    expect(body.datos.filas).toEqual([['2026-11', 1, price(100)]]);
    const [inventory] = body.complementos;
    expect(inventory.datos.detalle.filas).toEqual([
      ['Prenda CH-3', 'Retro', 'Chaqueta', 'Otoño', price(100), null, null, 'publicada'],
    ]);
  });

  it('agrupa las prendas vendidas por la dimensión que pide el plan', async () => {
    fakeAi.routes['/assistant/plan'] = () => ({ json: { consulta: 'mas_vendidos', parametros: { dimension: 'tipo' } } });
    fakeAi.routes['/assistant/answer'] = () => ({ json: { texto: 'Las chaquetas lideran.' } });

    const respuesta = await AsistenteService.responder('¿Qué tipo de prenda se vende más?');

    expect(respuesta.tabla.filas).toEqual([['Chaqueta', 2], ['Falda', 1]]);
  });

  it('reintenta una vez si el plan no cumple el contrato', async () => {
    let attempts = 0;
    fakeAi.routes['/assistant/plan'] = () => {
      attempts += 1;
      return { json: attempts === 1 ? { consulta: 'ventas_periodo', parametros: { agrupar: 'anio' } } : { consulta: 'pedidos_estado', parametros: {} } };
    };
    fakeAi.routes['/assistant/answer'] = () => ({ json: { texto: 'Tienes 1 pedido pendiente.' } });

    const respuesta = await AsistenteService.responder('¿Cómo van mis pedidos?');

    expect(planRequests()).toHaveLength(2);
    expect(respuesta.consulta).toBe('pedidos_estado');
    expect(respuesta.tabla.filas).toEqual(expect.arrayContaining([['pagado', 1], ['pendiente', 1]]));
  });

  it('responde con la limitación y las consultas disponibles si el plan sigue inválido tras el reintento', async () => {
    fakeAi.routes['/assistant/plan'] = () => ({ json: { consulta: 'borrar_todo', parametros: {} } });

    const respuesta = await AsistenteService.responder('Borra los pedidos');

    expect(planRequests()).toHaveLength(2);
    expect(answerRequests()).toHaveLength(0);
    expect(respuesta).toMatchObject({ consulta: null, tabla: null });
    expect(respuesta.consultas_disponibles).toHaveLength(11);
  });

  it('responde con la limitación si el servicio no encuentra una consulta del catálogo', async () => {
    fakeAi.routes['/assistant/plan'] = () => ({ json: { consulta: null, motivo: 'fuera_de_catalogo' } });

    const respuesta = await AsistenteService.responder('¿Qué clima hará mañana?');

    expect(planRequests()).toHaveLength(1);
    expect(respuesta.consulta).toBeNull();
    expect(respuesta.consultas_disponibles).toHaveLength(11);
  });

  it('sigue respondiendo con los reportes y un aviso si el servicio de IA no está disponible', async () => {
    fakeAi.routes['/assistant/plan'] = () => ({ status: 503 });

    const respuesta = await AsistenteService.responder('¿Cómo está el stock?');

    expect(respuesta.consulta).toBe('inventario_estado');
    expect(respuesta.tabla.filas).toEqual(expect.arrayContaining([['disponible', 1], ['vendida', 3]]));
    expect(respuesta.texto).toBeTruthy();
    expect(respuesta.aviso).toBeTruthy();
    expect(answerRequests()).toHaveLength(0);
  });

  it('usa el texto armado con los datos y un aviso si falla la redacción', async () => {
    fakeAi.routes['/assistant/plan'] = () => ({ json: { consulta: 'clientes_segmento', parametros: {} } });
    fakeAi.routes['/assistant/answer'] = () => ({ status: 503 });

    const respuesta = await AsistenteService.responder('¿Cuántos clientes nuevos tengo?');

    expect(respuesta.consulta).toBe('clientes_segmento');
    expect(respuesta.texto).toContain('nuevo');
    expect(respuesta.aviso).toBeTruthy();
  });

  it('no envía al servicio de IA preguntas sobre datos personales ni devuelve datos de clientes', async () => {
    const respuesta = await AsistenteService.responder('Dame el teléfono de Cliente Privado');

    expect(fakeAi.requests).toHaveLength(0);
    expect(respuesta.consulta).toBeNull();
    expect(JSON.stringify(respuesta)).not.toContain(CUSTOMER_PHONE);
  });

  it('no envía nombres ni teléfonos de clientes al redactar la respuesta', async () => {
    fakeAi.routes['/assistant/plan'] = () => ({ json: { consulta: 'pedidos_estado', parametros: {} } });
    fakeAi.routes['/assistant/answer'] = () => ({ json: { texto: 'Pedidos al día.' } });

    await AsistenteService.responder('¿Cómo van mis pedidos?');

    const sent = JSON.stringify(answerRequests()[0].body);
    expect(sent).not.toContain(CUSTOMER_PHONE);
    expect(sent).not.toContain('Cliente Privado');
  });
});

describe('parámetros del catálogo cerrado (TRD §4.4)', () => {
  const NOVEMBER = { desde: '2026-11-01', hasta: '2026-11-30' };

  async function askWithPlan(consulta, parametros) {
    fakeAi.routes['/assistant/plan'] = () => ({ json: { consulta, parametros } });
    fakeAi.routes['/assistant/answer'] = () => ({ json: { texto: 'Respuesta redactada.' } });
    return AsistenteService.responder('Pregunta del panel');
  }

  afterEach(() => Promise.all([Order.deleteMany({ origen: 'importado' }), Forecast.deleteMany({})]));

  it('ofrece al planificador los parámetros de cada consulta', async () => {
    await askWithPlan('inventario_estado', {});

    const offered = Object.fromEntries(planRequests()[0].body.consultas.map(
      ({ nombre, parametros }) => [nombre, Object.keys(parametros.properties).sort()],
    ));
    expect(offered).toEqual({
      prediccion_demanda: ['estilo', 'semana', 'tipo'],
      ganancia_periodo: ['desde', 'estilo', 'hasta', 'tipo'],
      sell_through: ['desde', 'dimension', 'hasta'],
      dias_hasta_venta: ['desde', 'dimension', 'hasta'],
      inventario_antiguedad: ['estilo', 'tipo'],
      mas_vendidos: ['desde', 'dimension', 'hasta'],
      clientes_segmento: ['segmento'],
      pedidos_estado: ['desde', 'estado', 'hasta'],
      kpi_resumen: ['desde', 'hasta'],
      ventas_periodo: ['agrupar', 'desde', 'estilo', 'hasta', 'tipo'],
      inventario_estado: ['coleccion', 'estilo', 'tipo'],
    });
  });

  it('calcula el sell-through por estilo cuando el plan trae la dimensión por defecto del servicio', async () => {
    const respuesta = await askWithPlan('sell_through', { dimension: 'estilo' });

    expect(planRequests()).toHaveLength(1);
    expect(respuesta.consulta).toBe('sell_through');
    expect(respuesta.tabla.filas).toEqual([['Retro', 75]]);
  });

  it('calcula el sell-through por tipo de prenda', async () => {
    const respuesta = await askWithPlan('sell_through', { dimension: 'tipo', ...NOVEMBER });

    expect(respuesta.periodo).toEqual(NOVEMBER);
    expect(respuesta.tabla.filas).toHaveLength(2);
    expect(respuesta.tabla.filas).toEqual(expect.arrayContaining([['Chaqueta', 66.7], ['Falda', 100]]));
  });

  it('calcula la mediana de días hasta la venta por tipo de prenda', async () => {
    const respuesta = await askWithPlan('dias_hasta_venta', { dimension: 'tipo' });

    expect(respuesta.tabla.filas).toHaveLength(2);
    expect(respuesta.tabla.filas).toEqual(expect.arrayContaining([['Chaqueta', 9.5], ['Falda', 10]]));
  });

  it('filtra el inventario por el nombre de la colección y del tipo, sin distinguir acentos ni mayúsculas', async () => {
    const respuesta = await askWithPlan('inventario_estado', { coleccion: 'otono', tipo: 'CHAQUETA' });

    expect(respuesta.tabla.filas).toEqual([['disponible', 1], ['vendida', 2]]);
  });

  it('filtra las ventas por estilo y tipo e incluye las ventas importadas enlazadas por SKU', async () => {
    await Order.create({
      codigo_orden: 'VZ-ASIS-IMP', origen: 'importado', total: 100, estado_flujo: 'pagado',
      fecha_pago: new Date('2026-11-12T12:00:00Z'),
      items: [{ product_id: null, titulo: 'Importada', sku: 'fa-1', precio_unitario: 100 }],
    });

    const faldas = await askWithPlan('ventas_periodo', { ...NOVEMBER, agrupar: 'mes', estilo: 'Retro', tipo: 'Falda' });
    const todas = await askWithPlan('ventas_periodo', { ...NOVEMBER, agrupar: 'mes' });

    expect(faldas.tabla.filas).toEqual([['2026-11', 1, 100]]);
    expect(todas.tabla.filas).toEqual([['2026-11', 2, 200]]);
  });

  it('lista las prendas disponibles con precio de venta, de compra y ganancia, y sin costo escribe «—» en vez de inventar 0', async () => {
    fakeAi.routes['/assistant/plan'] = () => ({ json: { consulta: 'inventario_estado', parametros: {} } });
    fakeAi.routes['/assistant/answer'] = () => ({ status: 503 });

    const respuesta = await AsistenteService.responder('¿Qué prendas tengo disponibles?');

    expect(respuesta.tabla.detalle.columnas.map(({ etiqueta }) => etiqueta)).toEqual([
      'Prenda', 'Estilo', 'Tipo', 'Colección', 'Precio de venta', 'Precio de compra', 'Ganancia bruta', 'Publicación',
    ]);
    expect(respuesta.tabla.detalle.filas).toEqual([['Prenda CH-3', 'Retro', 'Chaqueta', 'Otoño', 100, null, null, 'publicada']]);
    expect(respuesta.texto).toContain(`Prenda CH-3 · Retro · Chaqueta · Otoño · ${price(100)} · — · — · publicada`);
  });

  it('filtra la ganancia por tipo de prenda', async () => {
    const chaquetas = await askWithPlan('ganancia_periodo', { tipo: 'Chaqueta' });
    const faldas = await askWithPlan('ganancia_periodo', { tipo: 'Falda' });

    expect(chaquetas.tabla.filas[0]).toEqual([60, 0]);
    expect(faldas.tabla.filas[0]).toEqual([0, 0]);
  });

  it('filtra la antigüedad del inventario por tipo de prenda', async () => {
    const chaquetas = await askWithPlan('inventario_antiguedad', { tipo: 'Chaqueta' });
    const faldas = await askWithPlan('inventario_antiguedad', { tipo: 'Falda' });

    expect(chaquetas.tabla.filas[0]).toEqual(['Disponibles publicadas', 1]);
    expect(faldas.tabla.filas[0]).toEqual(['Disponibles publicadas', 0]);
  });

  it('devuelve la demanda esperada con su rango, origen y fecha de entrenamiento, filtrada por tipo', async () => {
    const [estilo, chaqueta, falda] = await Promise.all([
      Style.findOne({ slug: 'retro' }), GarmentType.findOne({ slug: 'chaqueta' }), GarmentType.findOne({ slug: 'falda' }),
    ]);
    const prediction = (tipo, esperado) => ({
      estilo_id: estilo._id, tipo_id: tipo._id, semana: new Date('2026-12-07T00:00:00Z'), esperado, minimo: 1, maximo: 4,
    });
    await Forecast.create({
      fecha_entrenamiento: new Date('2026-11-30T04:00:00Z'), origen: 'modelo', semanas_usadas: 30, mae_modelo: 0.4,
      mae_referencia: 0.6, predicciones: [prediction(chaqueta, 3), prediction(falda, 2)],
    });

    const respuesta = await askWithPlan('prediccion_demanda', { tipo: 'Falda' });

    expect(respuesta.tabla.columnas.map(({ etiqueta }) => etiqueta)).toEqual([
      'Estilo', 'Tipo', 'Semana', 'Esperado', 'Mínimo', 'Máximo', 'Origen', 'Entrenado',
    ]);
    expect(respuesta.tabla.filas).toEqual([['Retro', 'Falda', '2026-12-07', 2, 1, 4, 'modelo', '2026-11-30']]);
  });

  it('acota los pedidos por estado al rango de fechas del plan', async () => {
    const respuesta = await askWithPlan('pedidos_estado', { hasta: '2020-01-01' });

    expect(respuesta.periodo).toEqual({ desde: null, hasta: '2020-01-01' });
    expect(respuesta.tabla.filas).toEqual([['reservas activas', 0]]);
  });

  it('resume los indicadores con las ventas del periodo que pide el plan', async () => {
    const noviembre = await askWithPlan('kpi_resumen', NOVEMBER);
    const octubre = await askWithPlan('kpi_resumen', { desde: '2026-10-01', hasta: '2026-10-31' });

    expect(noviembre.periodo).toEqual(NOVEMBER);
    expect(noviembre.tabla.filas).toEqual([[100, 1, 1, 0]]);
    expect(octubre.tabla.filas).toEqual([[0, 1, 1, 0]]);
  });

  it('avisa sin ejecutar la consulta si el estilo, la colección o el tipo del plan no existen', async () => {
    const respuesta = await askWithPlan('inventario_estado', { estilo: 'Inexistente' });

    expect(respuesta).toMatchObject({ consulta: 'inventario_estado', tabla: null });
    expect(respuesta.texto).toContain('Inexistente');
    expect(answerRequests()).toHaveLength(0);
  });
});
