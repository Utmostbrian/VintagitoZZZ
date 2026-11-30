import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AI_TEST_TIMEOUT_MS, AI_TEST_TOKEN, aiEnv, startFakeAiService } from './fakeAiService.js';

let fakeAi;
let AI_ROUTES;
let postToAiService;

beforeAll(async () => {
  fakeAi = await startFakeAiService();
  // La configuración se lee al importar: vitest aísla los módulos por archivo de test.
  Object.assign(process.env, aiEnv(fakeAi.url));
  ({ AI_ROUTES, postToAiService } = await import('../src/services/aiServiceClient.js'));
});

afterAll(() => fakeAi.stop());

beforeEach(() => fakeAi.reset());

const expectUnavailable = async (promise, reason) => {
  await expect(promise).rejects.toMatchObject({ status: 503, code: 'IA_NO_DISPONIBLE', details: { motivo: reason } });
};

describe('postToAiService', () => {
  it('envía el token interno y el id de la petición, y devuelve el JSON del servicio', async () => {
    fakeAi.routes[AI_ROUTES.answer] = () => ({ json: { texto: 'Hola' } });

    const response = await postToAiService(AI_ROUTES.answer, { pregunta: '¿ventas?' }, { requestId: 'req-123' });

    expect(response).toEqual({ texto: 'Hola' });
    expect(fakeAi.requests[0].headers['x-internal-token']).toBe(AI_TEST_TOKEN);
    expect(fakeAi.requests[0].headers['x-request-id']).toBe('req-123');
    expect(fakeAi.requests[0].body).toEqual({ pregunta: '¿ventas?' });
  });

  it('responde 503 con motivo token_rechazado si el servicio devuelve 401', async () => {
    fakeAi.routes[AI_ROUTES.forecast] = () => ({ status: 401, json: { detail: 'token' } });
    await expectUnavailable(postToAiService(AI_ROUTES.forecast, {}), 'token_rechazado');
  });

  it('responde 503 con motivo solicitud_rechazada si el servicio devuelve 422', async () => {
    fakeAi.routes[AI_ROUTES.forecast] = () => ({ status: 422, json: { detail: [] } });
    await expectUnavailable(postToAiService(AI_ROUTES.forecast, {}), 'solicitud_rechazada');
  });

  it('responde 503 con motivo error_servicio si el servicio falla', async () => {
    fakeAi.routes[AI_ROUTES.answer] = () => ({ status: 503, json: { detail: 'sin proveedor' } });
    await expectUnavailable(postToAiService(AI_ROUTES.answer, {}), 'error_servicio');
  });

  it('corta la llamada al vencer AI_TIMEOUT_MS', async () => {
    fakeAi.routes[AI_ROUTES.plan] = () => ({ json: {}, delayMs: AI_TEST_TIMEOUT_MS * 2 });
    await expectUnavailable(postToAiService(AI_ROUTES.plan, {}), 'timeout');
  });
});
