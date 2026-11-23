import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { askAssistant } from '@/services/adminService';
import { ChatMessage, UNAVAILABLE_NOTICE } from './ChatMessage';
import { ConversationList } from './ConversationList';
import { formatDay, formatTime } from './chatFormat';
import { useConversations } from './useConversations';

const GREETING = { id: 'saludo', autor: 'asistente', texto: '¡Hola! Puedo ayudarte con productos, ventas y contenido.\n¿Qué necesitas revisar hoy?' };

// RNF-09: si el servicio de IA o el LLM no responde, se avisa y se ofrece el reporte en vez de un error genérico.
const isUnavailable = (error) => error.status === 503 || error.name === 'TimeoutError';

function Composer({ inputRef, disabled, onSend }) {
  const [draft, setDraft] = useState('');
  const message = draft.trim();

  function handleSubmit(event) {
    event.preventDefault();
    if (!message || disabled) return;
    onSend(message);
    setDraft('');
  }

  return (
    <form onSubmit={handleSubmit} className="border-t border-field px-4 pt-5 pb-3 md:px-6">
      <div className="flex items-center gap-3 rounded-panel border border-field bg-paper py-2 pr-2 pl-4 focus-within:border-ink">
        <label htmlFor="chat-ia-mensaje" className="sr-only">
          Escribe tu mensaje
        </label>
        <input
          id="chat-ia-mensaje"
          ref={inputRef}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Escribe tu mensaje…"
          autoComplete="off"
          className="min-h-11 min-w-0 flex-1 bg-transparent text-sm placeholder:text-muted focus:outline-none"
        />
        <button
          type="submit"
          aria-label="Enviar mensaje"
          disabled={!message || disabled}
          className="flex size-11 shrink-0 items-center justify-center rounded-panel bg-ink text-paper hover:bg-strong disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Icon name="send" className="size-5" />
        </button>
      </div>
      <p className="mt-3 text-center text-xs text-muted">La IA puede cometer errores. Revisa la información importante.</p>
    </form>
  );
}

/** P-12 Chat IA (RF-24): preguntas en lenguaje natural respondidas con el catálogo cerrado de consultas. */
export default function AssistantChat() {
  const { conversations, startConversation, addMessage } = useConversations();
  const [activeId, setActiveId] = useState(null);
  const [waiting, setWaiting] = useState(false);
  const inputRef = useRef(null);
  const endRef = useRef(null);
  const active = conversations.find((conversation) => conversation.id === activeId);
  const messages = active?.mensajes ?? [];
  const startedAt = messages[0]?.fecha ?? active?.actualizada;

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end' });
  }, [messages.length, waiting]);

  async function send(text) {
    const conversationId = active ? active.id : startConversation(text);
    setActiveId(conversationId);
    addMessage(conversationId, { autor: 'usuario', texto: text });
    setWaiting(true);
    try {
      const respuesta = await askAssistant(text);
      addMessage(conversationId, { autor: 'asistente', texto: respuesta.texto, respuesta });
    } catch (error) {
      addMessage(conversationId, isUnavailable(error) ? { autor: 'asistente', aviso: UNAVAILABLE_NOTICE } : { autor: 'asistente', texto: error.message });
    } finally {
      setWaiting(false);
    }
  }

  function startNew() {
    setActiveId(null);
    inputRef.current?.focus();
  }

  return (
    <div>
      <h1 className="font-heading text-[2.1rem] leading-tight">Chat IA</h1>
      <p className="mt-1 text-sm text-strong">Un asistente para gestionar mejor tu tienda.</p>

      <div className="mt-8 grid overflow-hidden rounded-panel bg-paper md:grid-cols-[minmax(240px,320px)_1fr]">
        <ConversationList conversations={conversations} activeId={activeId} onSelect={setActiveId} onNew={startNew} />

        <section aria-labelledby="chat-ia-titulo" className="flex min-h-[560px] min-w-0 flex-col md:min-h-[820px]">
          <header className="flex items-center gap-3 border-b border-field px-4 py-5 md:px-6">
            <img src="/assets/mascot/logo-logosinfondo.webp" alt="" width="48" height="48" className="size-12 object-contain" />
            <h2 id="chat-ia-titulo" className="font-display text-2xl">
              VINTAGITO IA
            </h2>
          </header>

          <div role="log" aria-label="Mensajes de la conversación" className="flex-1 overflow-y-auto px-4 py-6 md:px-6">
            <ol className="flex flex-col gap-6">
              {active && (
                <li className="text-center text-xs text-muted uppercase">
                  {formatDay(startedAt)} · {formatTime(startedAt)}
                </li>
              )}
              <ChatMessage message={{ ...GREETING, fecha: messages[0]?.fecha }} />
              {messages.map((message) => (
                <ChatMessage key={message.id} message={message} />
              ))}
              {waiting && (
                <li className="text-sm text-muted">
                  <p role="status">VINTAGITO IA está escribiendo…</p>
                </li>
              )}
              <li ref={endRef} aria-hidden="true" />
            </ol>
          </div>

          <Composer inputRef={inputRef} disabled={waiting} onSend={send} />
        </section>
      </div>
      <p className="mt-6 text-xs text-strong">El historial se guarda automáticamente.</p>
    </div>
  );
}
