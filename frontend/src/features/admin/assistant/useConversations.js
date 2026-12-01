import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { chatHistoryKey, readChatHistory, updateChatHistory } from '@/lib/chatHistory';

const byRecent = (a, b) => b.actualizada.localeCompare(a.actualizada);

/** Conversaciones del Chat IA de quien inició sesión, guardadas en su navegador (lib/chatHistory). */
export function useConversations() {
  const userId = useAuth().user.id;
  const [conversations, setConversations] = useState(() => readChatHistory(userId));
  const save = useCallback((update) => setConversations(updateChatHistory(userId, update)), [userId]);

  useEffect(() => {
    const syncFromOtherTab = (event) => {
      if (event.key === chatHistoryKey(userId)) setConversations(readChatHistory(userId));
    };
    window.addEventListener('storage', syncFromOtherTab);
    return () => window.removeEventListener('storage', syncFromOtherTab);
  }, [userId]);

  const startConversation = useCallback(
    (titulo) => {
      const id = crypto.randomUUID();
      save((current) => [{ id, titulo, actualizada: new Date().toISOString(), mensajes: [] }, ...current]);
      return id;
    },
    [save],
  );

  // Tras cerrar sesión la conversación ya no está guardada y la respuesta tardía no la recrea.
  const addMessage = useCallback(
    (conversationId, message) => {
      const fecha = new Date().toISOString();
      save((current) =>
        current
          .map((conversation) =>
            conversation.id === conversationId
              ? { ...conversation, actualizada: fecha, mensajes: [...conversation.mensajes, { id: crypto.randomUUID(), fecha, ...message }] }
              : conversation,
          )
          .sort(byRecent),
      );
    },
    [save],
  );

  const removeConversation = useCallback(
    (conversationId) => save((current) => current.filter((conversation) => conversation.id !== conversationId)),
    [save],
  );

  return { conversations, startConversation, addMessage, removeConversation };
}
