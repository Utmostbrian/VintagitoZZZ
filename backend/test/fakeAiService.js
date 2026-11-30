import { createServer } from 'node:http';

export const AI_TEST_TOKEN = 'token-sintetico-del-servicio-de-ia-para-tests';
// Holgado para que una máquina cargada no convierta respuestas normales del simulador en timeouts.
export const AI_TEST_TIMEOUT_MS = 3_000;

const readJson = async (request) => {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  return chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : null;
};

/**
 * Servicio de IA simulado en 127.0.0.1 con puerto libre. Cada ruta responde con el handler registrado en
 * `routes[path]`, que recibe `{ body, headers }` y devuelve `{ status, json, delayMs }`; guarda cada petición.
 */
export async function startFakeAiService() {
  const routes = {};
  const requests = [];
  const server = createServer(async (request, response) => {
    const body = await readJson(request);
    requests.push({ path: request.url, headers: request.headers, body });
    const handler = routes[request.url];
    const reply = handler ? await handler({ body, headers: request.headers }) : { status: 404 };
    const { status = 200, json = {}, delayMs = 0 } = reply;
    setTimeout(() => {
      response.writeHead(status, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify(json));
    }, delayMs);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  return {
    url: `http://127.0.0.1:${port}`,
    routes,
    requests,
    reset() {
      requests.length = 0;
      for (const path of Object.keys(routes)) delete routes[path];
    },
    stop: () => new Promise((resolve) => {
      server.closeAllConnections();
      server.close(resolve);
    }),
  };
}

/** Variables de entorno que activan las funciones de IA contra el servicio simulado. */
export const aiEnv = (url) => ({
  FEATURE_PREDICCION: 'true',
  FEATURE_ASISTENTE: 'true',
  IA_SERVICE_URL: url,
  AI_SERVICE_TOKEN: AI_TEST_TOKEN,
  AI_TIMEOUT_MS: String(AI_TEST_TIMEOUT_MS),
});
