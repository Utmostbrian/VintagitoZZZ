import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { chatHistoryKey, readChatHistory, writeChatHistory } from '@/lib/chatHistory';

const byRecent = (a, b) => b.actualizada.localeCompare(a.actualizada);

/** Conversaciones del Chat IA de quien inició sesión, guardadas en su navegador (lib/chatHistory). */
export function useConversations() {
  const userId = useAuth().user.id;
  const [conversations, setConversations] = useState(() => readChatHistory(userId));

  useEffect(() => writeChatHistory(userId, conversations), [userId, conversations]);

  // Cada pestaña reescribe la lista completa: sin releer lo que guardó otra, la pisaría.
  useEffect(() => {
    const syncFromOtherTab = (event) => {
      if (event.key === chatHistoryKey(userId)) setConversations(readChatHistory(userId));
    };
    window.addEventListener('storage', syncFromOtherTab);
    return () => window.removeEventListener('storage', syncFromOtherTab);
  }, [userId]);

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
