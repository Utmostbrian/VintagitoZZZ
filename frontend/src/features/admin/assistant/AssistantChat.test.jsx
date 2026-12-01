import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router';
import usersSeed from '@seed/users.dev.json';
import { afterEach, describe, expect, it } from 'vitest';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { chatHistoryKey } from '@/lib/chatHistory';
import { env } from '@/lib/env';
import { DAY_MS } from '@/lib/time';
import { apiPath, errorResponse } from '@/mocks/http';
import { server } from '@/mocks/server';
import { login, logout } from '@/services/authService';
import { RequireRole } from '../shell/RequireRole';
import AssistantChat from './AssistantChat';

const ADMIN = usersSeed.usuarios.find((user) => user.rol === 'admin');
const CURATOR = usersSeed.usuarios.find((user) => user.rol === 'curador');
const CONVERSATIONS_STORAGE_KEY = chatHistoryKey(ADMIN.id);

function SignOutButton() {
  const { signOut } = useAuth();
  return (
    <button type="button" onClick={signOut}>
      Cerrar sesión
    </button>
  );
}

async function renderChat() {
  await login({ email: ADMIN.email, password: env.mockAdminPassword });
  const view = render(
    <AuthProvider>
      <MemoryRouter>
        <SignOutButton />
        <RequireRole>
          <AssistantChat />
        </RequireRole>
      </MemoryRouter>
    </AuthProvider>,
  );
  await screen.findByRole('heading', { level: 1, name: 'Chat IA' });
  return view;
}

async function ask(question) {
  const user = userEvent.setup();
  await user.type(screen.getByRole('textbox', { name: 'Escribe tu mensaje' }), question);
  await user.keyboard('{Enter}');
  return user;
}

const thread = () => screen.getByRole('log', { name: 'Mensajes de la conversación' });
// La respuesta del mock empieza con la descripción de la consulta del catálogo que eligió.
const answer = (description) => within(thread()).findByText(new RegExp(`^${description}\\.`));
const SALES_ANSWER = 'Monto y cantidad de prendas vendidas';
const conversations = () => screen.getByRole('navigation', { name: 'Conversaciones' });
const PROFIT_ANSWER = 'Ganancia y prendas sin costo cargado';
const browserStorageText = () => Object.keys(localStorage).map((key) => localStorage.getItem(key)).join('\n');
const storedTitles = () => JSON.parse(localStorage.getItem(CONVERSATIONS_STORAGE_KEY)).map((conversation) => conversation.titulo);

afterEach(() => logout());

describe('Chat IA (P-12, RF-24)', () => {
  it('abre con el saludo del asistente, el aviso de errores y sin conversaciones guardadas', async () => {
    await renderChat();
    expect(within(thread()).getByText(/Puedo ayudarte con productos, ventas y contenido/)).toBeInTheDocument();
    expect(screen.getByText('La IA puede cometer errores. Revisa la información importante.')).toBeInTheDocument();
    expect(screen.getByText('El historial se guarda automáticamente.')).toBeInTheDocument();
    expect(within(conversations()).queryAllByRole('listitem')).toHaveLength(0);
    // Cambio 7: sin conversaciones la columna queda como la dibuja el wireframe, sin texto de estado vacío.
    expect(within(conversations()).queryByText(/conversaciones\./)).not.toBeInTheDocument();
  });

  it('desde lg la lista y el hilo reparten el ancho 319 : 833 y cada burbuja guarda su fracción del hilo', async () => {
    await renderChat();
    expect(conversations().parentElement).toHaveClass('lg:grid-cols-[319fr_833fr]');
    const bubble = (text) => within(thread()).getByText(text).closest('li').firstElementChild;
    expect(bubble(/Puedo ayudarte con productos/)).toHaveClass('lg:w-[calc(590/760*100%)]');
    await ask('¿Cómo está el stock de la tienda?');
    expect(bubble('¿Cómo está el stock de la tienda?')).toHaveClass('lg:w-[calc(529/760*100%)]');
    const reply = await answer('Prendas disponibles, reservadas y vendidas');
    expect(reply.closest('li').firstElementChild).toHaveClass('lg:w-[calc(665/760*100%)]');
  });

  it('responde con la cifra dentro de la burbuja, sin tabla, periodo ni enlace que el wireframe no dibuja', async () => {
    await renderChat();
    await ask('¿Cómo está el stock de la tienda?');
    expect(within(thread()).getByText('¿Cómo está el stock de la tienda?')).toBeInTheDocument();
    expect(await answer('Prendas disponibles, reservadas y vendidas')).toHaveTextContent(/Disponibles, Prendas: \d+/);
    expect(within(thread()).queryByRole('table')).not.toBeInTheDocument();
    expect(within(thread()).queryByText(/^Periodo:/)).not.toBeInTheDocument();
    expect(within(thread()).queryByRole('link')).not.toBeInTheDocument();
  });

  it('anuncia el hilo como una lista de mensajes dentro de la región que se actualiza', async () => {
    await renderChat();
    await ask('¿Cuánto vendí?');
    await answer(SALES_ANSWER);
    const messages = within(thread()).getByRole('list');
    expect(within(messages).getByText('¿Cuánto vendí?')).toBeInTheDocument();
  });

  it('mientras espera la respuesta, el aviso de escritura va dentro de un ítem de la lista', async () => {
    const reply = Promise.withResolvers();
    // Sin respuesta propia, MSW deja pasar la petición al handler real cuando se libera.
    server.use(http.post(apiPath('/api/admin/asistente'), () => reply.promise));
    await renderChat();
    await ask('¿Cuánto vendí?');

    const status = await within(thread()).findByRole('status');
    expect(status).toHaveTextContent('VINTAGITO IA está escribiendo…');
    for (const child of within(thread()).getByRole('list').children) expect(child).toHaveRole('listitem');

    reply.resolve();
    await answer(SALES_ANSWER);
  });

  it('guarda la conversación en el historial del navegador y la recupera al volver', async () => {
    const view = await renderChat();
    await ask('¿Cuánto vendí?');
    await answer(SALES_ANSWER);
    const today = within(conversations()).getByRole('list', { name: 'Hoy' });
    expect(within(today).getByRole('button', { name: /¿Cuánto vendí\?.*Finanzas/ })).toHaveAttribute('aria-current', 'true');
    view.unmount();

    await renderChat();
    await userEvent.setup().click(within(conversations()).getByRole('button', { name: /^¿Cuánto vendí\?/ }));
    expect(await answer(SALES_ANSWER)).toBeInTheDocument();
  });

  it('guarda la respuesta que llega después de salir del Chat IA y la muestra al volver', async () => {
    const reply = Promise.withResolvers();
    server.use(http.post(apiPath('/api/admin/asistente'), () => reply.promise));
    const view = await renderChat();
    await ask('¿Cuánto vendí?');
    await within(thread()).findByRole('status');
    view.unmount();

    reply.resolve();
    await waitFor(() => expect(browserStorageText()).toContain(SALES_ANSWER));

    await renderChat();
    await userEvent.setup().click(within(conversations()).getByRole('button', { name: /^¿Cuánto vendí\?/ }));
    expect(await answer(SALES_ANSWER)).toBeInTheDocument();
  });

  it('la respuesta que llega después de cerrar sesión no vuelve a dejar cifras en el navegador', async () => {
    const reply = Promise.withResolvers();
    const lateAnswer = { texto: PROFIT_ANSWER, consulta: 'ganancia_periodo' };
    // Respuesta fija: el mock real ya rechaza la sesión cerrada y la tardía no traería cifras.
    server.use(http.post(apiPath('/api/admin/asistente'), () => reply.promise.then(() => HttpResponse.json(lateAnswer))));
    await renderChat();
    const user = await ask('¿Cuál fue mi ganancia?');
    await within(thread()).findByRole('status');
    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }));
    await waitFor(() => expect(screen.queryByRole('heading', { level: 1, name: 'Chat IA' })).not.toBeInTheDocument());

    reply.resolve();
    // La respuesta tardía no deja señal visible: se le da tiempo de sobra antes de mirar el navegador.
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(browserStorageText()).not.toContain('¿Cuál fue mi ganancia?');
    expect(browserStorageText()).not.toContain(PROFIT_ANSWER);
  });

  it('conserva la conversación que guardó otra pestaña cuando esta pestaña escribe la suya', async () => {
    await renderChat();
    const fromOtherTab = JSON.stringify([{ id: 'c-otra', titulo: 'cuanto vendi', actualizada: new Date().toISOString(), mensajes: [] }]);
    localStorage.setItem(CONVERSATIONS_STORAGE_KEY, fromOtherTab);
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: CONVERSATIONS_STORAGE_KEY, newValue: fromOtherTab }));
    });
    expect(await within(conversations()).findByRole('button', { name: /^cuanto vendi/ })).toBeInTheDocument();

    await ask('como esta mi inventario');

    await waitFor(() => expect(storedTitles()).toEqual(['como esta mi inventario', 'cuanto vendi']));
  });

  it('sin conversaciones no deja ninguna clave del chat en el navegador', async () => {
    await renderChat();
    expect(localStorage.getItem(CONVERSATIONS_STORAGE_KEY)).toBeNull();
  });

  it('al cerrar sesión borra del navegador el historial con las cifras del administrador', async () => {
    await renderChat();
    const user = await ask('¿Cuál fue mi ganancia?');
    await answer(PROFIT_ANSWER);
    expect(browserStorageText()).toContain(PROFIT_ANSWER);

    await user.click(screen.getByRole('button', { name: 'Cerrar sesión' }));

    await waitFor(() => expect(screen.queryByRole('heading', { level: 1, name: 'Chat IA' })).not.toBeInTheDocument());
    expect(browserStorageText()).not.toContain(PROFIT_ANSWER);
  });

  it('si la sesión terminó sin cerrarla, el historial se borra cuando entra otro usuario', async () => {
    const view = await renderChat();
    await ask('¿Cuál fue mi ganancia?');
    await answer(PROFIT_ANSWER);
    view.unmount();
    await logout();

    await login({ email: CURATOR.email, password: env.mockAdminPassword });
    render(
      <AuthProvider>
        <SignOutButton />
      </AuthProvider>,
    );

    await waitFor(() => expect(browserStorageText()).not.toContain(PROFIT_ANSWER));
  });

  it('separa las conversaciones de hoy y las anteriores y las filtra con el buscador', async () => {
    const yesterday = new Date(Date.now() - DAY_MS).toISOString();
    const stored = [{ id: 'c-1', titulo: 'Guía de tallas', actualizada: yesterday, mensajes: [] }];
    localStorage.setItem(CONVERSATIONS_STORAGE_KEY, JSON.stringify(stored));
    await renderChat();
    await ask('¿Cuántos pedidos están pendientes?');
    await answer('Pedidos por estado y reservas activas');

    const previous = within(conversations()).getByRole('list', { name: 'Anteriores' });
    expect(within(previous).getByRole('button', { name: /^Guía de tallas/ })).toBeInTheDocument();

    await userEvent.setup().type(within(conversations()).getByRole('searchbox', { name: 'Buscar conversación' }), 'tallas');
    expect(within(conversations()).queryByRole('button', { name: /pedidos/ })).not.toBeInTheDocument();
    expect(within(conversations()).getByRole('button', { name: /^Guía de tallas/ })).toBeInTheDocument();
  });

  it('«Nueva conversación» deja el hilo vacío y conserva el historial', async () => {
    await renderChat();
    const user = await ask('¿Cuál fue mi ganancia?');
    await answer(PROFIT_ANSWER);
    const newConversation = screen.getByRole('button', { name: '+ Nueva conversación' });
    expect(newConversation).toHaveClass('h-11', 'lg:pointer-fine:h-10');
    await user.click(newConversation);
    expect(within(thread()).queryByText('¿Cuál fue mi ganancia?')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Escribe tu mensaje' })).toHaveFocus();
    expect(within(conversations()).getByRole('button', { name: /^¿Cuál fue mi ganancia\?/ })).toBeInTheDocument();
  });

  it('ante una pregunta fuera del catálogo cuenta en prosa lo que sí puede responder', async () => {
    await renderChat();
    await ask('¿Qué clima hará mañana?');
    const reply = await within(thread()).findByText(/^Eso no lo puedo responder con los datos de la tienda/);
    expect(reply).toHaveTextContent('ventas y ganancia');
    expect(reply).not.toHaveTextContent('Indicadores del dashboard');
    expect(within(thread()).queryByRole('list', { name: 'Consultas disponibles' })).not.toBeInTheDocument();
  });

  it('si el asistente no responde lo avisa con una línea de texto, sin bloquear el panel (RNF-09)', async () => {
    server.use(http.post(apiPath('/api/admin/asistente'), () => errorResponse(503, 'IA_NO_DISPONIBLE', 'Servicio no disponible')));
    await renderChat();
    await ask('¿Cuánto vendí?');
    expect(await within(thread()).findByText(/El asistente no está disponible en este momento/)).toBeInTheDocument();
    expect(within(thread()).queryByRole('link')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Escribe tu mensaje' })).toBeEnabled();
  });

  it('si el asistente supera el tiempo máximo (arranque en frío de Render) avisa lo mismo que con 503 (RNF-09)', async () => {
    server.use(http.post(apiPath('/api/admin/asistente'), () => delay('infinite')));
    await renderChat();
    const configuredTimeout = env.apiTimeoutMs;
    env.apiTimeoutMs = 20;
    try {
      await ask('¿Cuánto vendí?');
      expect(await within(thread()).findByText(/El asistente no está disponible en este momento/)).toBeInTheDocument();
    } finally {
      env.apiTimeoutMs = configuredTimeout;
    }
  });

  it('en pantallas táctiles anchas Enviar y Nueva conversación conservan 44 px; la medida del SVG solo aplica con puntero fino', async () => {
    await renderChat();

    expect(screen.getByRole('button', { name: 'Enviar mensaje' })).toHaveClass('size-11', 'lg:pointer-fine:size-10');
  });

  it('«Nueva conversación» solo aparece cuando el chat de inicio ya tiene una consulta', async () => {
    await renderChat();

    expect(screen.queryByRole('button', { name: '+ Nueva conversación' })).not.toBeInTheDocument();
  });

  it('al pasar el puntero por una conversación no activa, la hora sube a text-strong para cumplir AA sobre el fondo canvas', async () => {
    const stored = [{ id: 'c-1', titulo: 'Guía de tallas', actualizada: new Date().toISOString(), mensajes: [] }];
    localStorage.setItem(CONVERSATIONS_STORAGE_KEY, JSON.stringify(stored));
    await renderChat();

    const conversation = within(conversations()).getByRole('button', { name: /^Guía de tallas/ });
    expect(conversation).toHaveClass('group', 'hover:bg-canvas');
    // text-muted (#777482) sobre canvas (#f7f7fa) da 4,26:1; text-strong (#292735) da 13,68:1.
    expect(within(conversation).getByText(/\d{1,2}:\d{2}/)).toHaveClass('text-muted', 'group-hover:text-strong');
  });

  it('muestra cada párrafo de la respuesta por separado', async () => {
    const stored = [
      {
        id: 'c-1',
        titulo: 'Reposición de stock',
        actualizada: new Date().toISOString(),
        mensajes: [{ id: 'm-1', autor: 'asistente', fecha: new Date().toISOString(), texto: 'Tienes 25 agotados.\n\n¿Quieres consultar el inventario?' }],
      },
    ];
    localStorage.setItem(CONVERSATIONS_STORAGE_KEY, JSON.stringify(stored));
    await renderChat();
    await userEvent.setup().click(within(conversations()).getByRole('button', { name: /^Reposición de stock/ }));
    expect(within(thread()).getByText('Tienes 25 agotados.')).toBeInstanceOf(HTMLParagraphElement);
    expect(within(thread()).getByText('¿Quieres consultar el inventario?')).toBeInstanceOf(HTMLParagraphElement);
  });

  it('no envía un mensaje vacío', async () => {
    await renderChat();
    expect(screen.getByRole('button', { name: 'Enviar mensaje' })).toBeDisabled();
  });
});
