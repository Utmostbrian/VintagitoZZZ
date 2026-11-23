import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { AuthProvider } from '@/context/AuthContext';
import { env } from '@/lib/env';
import { apiPath, errorResponse } from '@/mocks/http';
import { server } from '@/mocks/server';
import { login, logout } from '@/services/authService';
import { RequireRole } from '../shell/RequireRole';
import AssistantChat from './AssistantChat';
import { CONVERSATIONS_STORAGE_KEY } from './useConversations';

const DAY_MS = 86_400_000;

async function renderChat() {
  await login({ email: 'admin@vintagitozzz.test', password: env.mockAdminPassword });
  const view = render(
    <AuthProvider>
      <MemoryRouter>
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
const conversations = () => screen.getByRole('navigation', { name: 'Conversaciones' });

afterEach(() => logout());

describe('Chat IA (P-12, RF-24)', () => {
  it('abre con el saludo del asistente, el aviso de errores y sin conversaciones guardadas', async () => {
    await renderChat();
    expect(within(thread()).getByText(/Puedo ayudarte con productos, ventas y contenido/)).toBeInTheDocument();
    expect(screen.getByText('La IA puede cometer errores. Revisa la información importante.')).toBeInTheDocument();
    expect(screen.getByText('El historial se guarda automáticamente.')).toBeInTheDocument();
    expect(within(conversations()).getByText('Todavía no tienes conversaciones.')).toBeInTheDocument();
  });

  it('responde con la cifra, el periodo, la tabla y el enlace al reporte', async () => {
    await renderChat();
    await ask('¿Cómo está el stock de la tienda?');
    expect(within(thread()).getByText('¿Cómo está el stock de la tienda?')).toBeInTheDocument();
    const table = await within(thread()).findByRole('table');
    expect(within(table).getByRole('row', { name: /Disponibles/ })).toBeInTheDocument();
    expect(within(thread()).getByText(/^Periodo:/)).toBeInTheDocument();
    expect(within(thread()).getByRole('link', { name: 'Ver reporte en Inventario' })).toHaveAttribute('href', '/admin/inventario');
  });

  it('anuncia el hilo como una lista de mensajes dentro de la región que se actualiza', async () => {
    await renderChat();
    await ask('¿Cuánto vendí?');
    await within(thread()).findByRole('table');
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
    await within(thread()).findByRole('table');
  });

  it('guarda la conversación en el historial del navegador y la recupera al volver', async () => {
    const view = await renderChat();
    await ask('¿Cuánto vendí?');
    await within(thread()).findByRole('table');
    const today = within(conversations()).getByRole('list', { name: 'Hoy' });
    expect(within(today).getByRole('button', { name: /¿Cuánto vendí\?.*Finanzas/ })).toHaveAttribute('aria-current', 'true');
    view.unmount();

    await renderChat();
    await userEvent.setup().click(within(conversations()).getByRole('button', { name: /¿Cuánto vendí\?/ }));
    expect(within(thread()).getByRole('table')).toBeInTheDocument();
  });

  it('separa las conversaciones de hoy y las anteriores y las filtra con el buscador', async () => {
    const yesterday = new Date(Date.now() - DAY_MS).toISOString();
    const stored = [{ id: 'c-1', titulo: 'Guía de tallas', actualizada: yesterday, mensajes: [] }];
    localStorage.setItem(CONVERSATIONS_STORAGE_KEY, JSON.stringify(stored));
    await renderChat();
    await ask('¿Cuántos pedidos están pendientes?');
    await within(thread()).findByRole('table');

    const previous = within(conversations()).getByRole('list', { name: 'Anteriores' });
    expect(within(previous).getByRole('button', { name: /Guía de tallas/ })).toBeInTheDocument();

    await userEvent.setup().type(within(conversations()).getByRole('searchbox', { name: 'Buscar conversación' }), 'tallas');
    expect(within(conversations()).queryByRole('button', { name: /pedidos/ })).not.toBeInTheDocument();
    expect(within(conversations()).getByRole('button', { name: /Guía de tallas/ })).toBeInTheDocument();
  });

  it('«Nueva conversación» deja el hilo vacío y conserva el historial', async () => {
    await renderChat();
    const user = await ask('¿Cuál fue mi ganancia?');
    await within(thread()).findByRole('table');
    await user.click(screen.getByRole('button', { name: '+ Nueva conversación' }));
    expect(within(thread()).queryByText('¿Cuál fue mi ganancia?')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Escribe tu mensaje' })).toHaveFocus();
    expect(within(conversations()).getByRole('button', { name: /¿Cuál fue mi ganancia\?/ })).toBeInTheDocument();
  });

  it('ante una pregunta fuera del catálogo muestra las consultas disponibles', async () => {
    await renderChat();
    await ask('¿Qué clima hará mañana?');
    const suggestions = await within(thread()).findByRole('list', { name: 'Consultas disponibles' });
    expect(within(suggestions).getAllByRole('listitem')).toHaveLength(11);
  });

  it('si el asistente no responde avisa y enlaza al reporte, sin bloquear el panel (RNF-09)', async () => {
    server.use(http.post(apiPath('/api/admin/asistente'), () => errorResponse(503, 'IA_NO_DISPONIBLE', 'Servicio no disponible')));
    await renderChat();
    await ask('¿Cuánto vendí?');
    expect(await within(thread()).findByText(/El asistente no está disponible en este momento/)).toBeInTheDocument();
    expect(within(thread()).getByRole('link', { name: 'Ver reportes en Finanzas' })).toHaveAttribute('href', '/admin/finanzas');
    expect(screen.getByRole('textbox', { name: 'Escribe tu mensaje' })).toBeEnabled();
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
    await userEvent.setup().click(within(conversations()).getByRole('button', { name: /Reposición de stock/ }));
    expect(within(thread()).getByText('Tienes 25 agotados.')).toBeInstanceOf(HTMLParagraphElement);
    expect(within(thread()).getByText('¿Quieres consultar el inventario?')).toBeInstanceOf(HTMLParagraphElement);
  });

  it('no envía un mensaje vacío', async () => {
    await renderChat();
    expect(screen.getByRole('button', { name: 'Enviar mensaje' })).toBeDisabled();
  });
});
