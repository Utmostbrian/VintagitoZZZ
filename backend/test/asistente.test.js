import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Coleccion, Customer, GarmentType, Order, Product, Style } from '@vintagitozzz/database';
import { startMemoryDb } from '@vintagitozzz/database/testing';
import { AI_TEST_TOKEN, aiEnv, startFakeAiService } from './fakeAiService.js';

const CUSTOMER_PHONE = '59170000001';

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
    items: [{ product_id: vendida1._id, titulo: vendida1.titulo, sku: vendida1.sku, precio_unitario: 100 }],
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
      consulta: 'ventas_periodo', periodo: { desde: '2026-11-01', hasta: '2026-11-30' }, datos: respuesta.tabla,
    });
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
