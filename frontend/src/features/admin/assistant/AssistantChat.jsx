import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/ui/Icon';
import { Presence } from '@/components/ui/Presence';
import { askAssistant } from '@/services/adminService';
import { DeleteDialog } from '../inventory/DeleteDialog';
import { ChatMessage, TypingMessage } from './ChatMessage';
import { ConversationList } from './ConversationList';
import { GREETING, formatDay, formatTime, recentHistory } from './chatFormat';
import { useConversations } from './useConversations';

// RNF-09: si el servicio de IA o el LLM no responde, se avisa y se remite a los reportes en vez de un error genérico.
const isUnavailable = (error) => error.status === 503 || error.name === 'TimeoutError';
const UNAVAILABLE_TEXT = 'El asistente no está disponible en este momento. El resto del panel sigue funcionando y las cifras están en los reportes.';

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
    <form onSubmit={handleSubmit} className="border-t border-field px-4 pt-5 pb-4 lg:pr-[49px] lg:pl-6">
      <div className="flex h-14 items-center rounded-[7px] border border-field bg-paper pr-[10px] pl-[19px] focus-within:border-ink">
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
          className="min-h-11 min-w-0 flex-1 bg-transparent text-xs placeholder:text-muted focus:outline-none"
        />
        <button
          type="submit"
          aria-label="Enviar mensaje"
          disabled={!message || disabled}
          className="flex size-11 shrink-0 items-center justify-center rounded-md bg-ink text-paper hover:bg-strong disabled:cursor-not-allowed lg:pointer-fine:size-10"
        >
          <Icon name="send" className="size-5" />
        </button>
      </div>
      <p className="mt-[23px] text-center text-[10px] leading-none text-muted lg:pr-[5px]">La IA puede cometer errores. Revisa la información importante.</p>
    </form>
  );
}

/** P-12 Chat IA (RF-24): preguntas en lenguaje natural respondidas con el catálogo cerrado de consultas. */
export default function AssistantChat() {
  const { conversations, startConversation, addMessage, removeConversation } = useConversations();
  const [activeId, setActiveId] = useState(null);
  const [toDelete, setToDelete] = useState(null);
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
    const historial = recentHistory(messages);
    setActiveId(conversationId);
    addMessage(conversationId, { autor: 'usuario', texto: text });
    setWaiting(true);
    try {
      const respuesta = await askAssistant(text, historial);
      addMessage(conversationId, { autor: 'asistente', texto: respuesta.texto, consulta: respuesta.consulta });
    } catch (error) {
      addMessage(conversationId, { autor: 'asistente', texto: isUnavailable(error) ? UNAVAILABLE_TEXT : error.message });
    } finally {
      setWaiting(false);
    }
  }

  function startNew() {
    setActiveId(null);
    inputRef.current?.focus();
  }

  function deleteConversation(conversation) {
    removeConversation(conversation.id);
    setToDelete(null);
    if (conversation.id === activeId) startNew();
  }

  return (
    <div className="text-ink lg:pr-7 lg:pl-9">
      <h1 className="pt-2 font-heading text-4xl leading-none">Chat IA</h1>
      <p className="mt-2 text-sm text-strong">Un asistente para gestionar mejor tu tienda.</p>

      <div className="mt-7 grid overflow-hidden rounded-panel bg-paper md:grid-cols-[minmax(240px,319px)_1fr] lg:h-[824px] lg:grid-cols-[319fr_833fr]">
        <ConversationList conversations={conversations} activeId={activeId} onSelect={setActiveId} onNew={messages.length ? startNew : undefined} onDelete={setToDelete} />

        <section aria-labelledby="chat-ia-titulo" className="flex min-h-[560px] min-w-0 flex-col md:min-h-[820px] lg:min-h-0">
          <header className="flex h-[85px] shrink-0 items-center gap-[11px] border-b border-field px-4 lg:pl-[18px]">
            <span className="relative h-[51px] w-[52px] shrink-0 overflow-hidden rounded-full">
              <img src="/assets/mascot/logoprincipal.webp" alt="" width="800" height="799" className="absolute -top-[9px] -left-[7px] h-[72px] w-[65.5px] max-w-none" />
            </span>
            <h2 id="chat-ia-titulo" className="relative top-px font-display text-base leading-none">
              VINTAGITO IA
            </h2>
          </header>

          <div role="log" aria-label="Mensajes de la conversación" className="flex-1 overflow-y-auto px-4 pt-6 pb-6 lg:pr-[49px] lg:pl-6">
            <ol className="flex flex-col gap-6">
              {active && (
                <li className="mb-[5px] text-center text-[10px] leading-none tracking-[0.02em] text-muted uppercase lg:pr-[26px]">
                  {formatDay(startedAt)} · {formatTime(startedAt)}
                </li>
              )}
              <ChatMessage message={{ ...GREETING, fecha: messages[0]?.fecha }} />
              {messages.map((message) => (
                <ChatMessage key={message.id} message={message} />
              ))}
              {waiting && <TypingMessage />}
              <li ref={endRef} aria-hidden="true" />
            </ol>
          </div>

          <Composer inputRef={inputRef} disabled={waiting} onSend={send} />
        </section>
      </div>
      <p className="mt-5 text-[10px] text-strong">El historial se guarda automáticamente.</p>
      <Presence when={toDelete}>
        {(conversation) => (
          <DeleteDialog
            item={conversation}
            title="¿Eliminar conversación?"
            message="Se borra de este navegador y no podrás recuperarla."
            onClose={() => setToDelete(null)}
            onConfirm={deleteConversation}
          />
        )}
      </Presence>
    </div>
  );
}
