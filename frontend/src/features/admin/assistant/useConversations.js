import { useCallback, useEffect, useState } from 'react';

export const CONVERSATIONS_STORAGE_KEY = 'vintagitozzz:chat-ia';

function readStored() {
  try {
    const stored = JSON.parse(localStorage.getItem(CONVERSATIONS_STORAGE_KEY));
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

const byRecent = (a, b) => b.actualizada.localeCompare(a.actualizada);

/**
 * Historial del chat en el navegador del administrador: el endpoint del asistente es síncrono y
 * no guarda conversaciones (TRD v1.4 4.4). Solo contiene cifras agregadas, nunca datos de clientes.
 */
export function useConversations() {
  const [conversations, setConversations] = useState(readStored);

  useEffect(() => {
    try {
      localStorage.setItem(CONVERSATIONS_STORAGE_KEY, JSON.stringify(conversations));
    } catch {
      // Almacenamiento bloqueado (modo privado): el historial dura lo que la pestaña.
    }
  }, [conversations]);

  // Cada pestaña reescribe la lista completa: sin releer lo que guardó otra, la pisaría.
  useEffect(() => {
    const syncFromOtherTab = (event) => {
      if (event.key === CONVERSATIONS_STORAGE_KEY) setConversations(readStored());
    };
    window.addEventListener('storage', syncFromOtherTab);
    return () => window.removeEventListener('storage', syncFromOtherTab);
  }, []);

  const startConversation = useCallback((titulo) => {
    const id = crypto.randomUUID();
    setConversations((current) => [{ id, titulo, actualizada: new Date().toISOString(), mensajes: [] }, ...current]);
    return id;
  }, []);

  const addMessage = useCallback((conversationId, message) => {
    const fecha = new Date().toISOString();
    setConversations((current) =>
      current
        .map((conversation) =>
          conversation.id === conversationId
            ? { ...conversation, actualizada: fecha, mensajes: [...conversation.mensajes, { id: crypto.randomUUID(), fecha, ...message }] }
            : conversation,
        )
        .sort(byRecent),
    );
  }, []);

  return { conversations, startConversation, addMessage };
}
