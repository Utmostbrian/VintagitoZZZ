const STORAGE_KEY_PREFIX = 'vintagitozzz:chat-ia';

// Almacenamiento bloqueado o lleno: el historial queda en memoria lo que dure la pestaña y manda sobre lo guardado.
const unsavedHistory = new Map();

/**
 * Historial del Chat IA en el navegador (TRD v1.4 4.4: el endpoint no guarda conversaciones).
 * Trae cifras que solo ve el administrador, por eso va por usuario y no sobrevive a su sesión.
 */
export const chatHistoryKey = (userId) => `${STORAGE_KEY_PREFIX}:${userId}`;

export function readChatHistory(userId) {
  if (unsavedHistory.has(userId)) return unsavedHistory.get(userId);
  try {
    const stored = JSON.parse(localStorage.getItem(chatHistoryKey(userId)));
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

function writeChatHistory(userId, conversations) {
  try {
    if (conversations.length) localStorage.setItem(chatHistoryKey(userId), JSON.stringify(conversations));
    else localStorage.removeItem(chatHistoryKey(userId));
    unsavedHistory.delete(userId);
  } catch {
    unsavedHistory.set(userId, conversations);
  }
}

/**
 * Aplica `update` sobre lo guardado y no sobre el estado de la pantalla: así no pisa lo que
 * escribió otra pestaña y una respuesta que llega con el chat cerrado igual queda guardada.
 */
export function updateChatHistory(userId, update) {
  const conversations = update(readChatHistory(userId));
  writeChatHistory(userId, conversations);
  return conversations;
}

/** Borra el historial de todos los usuarios salvo el de `keepUserId`; sin él, el de todos. */
export function clearChatHistory(keepUserId) {
  [...unsavedHistory.keys()].filter((userId) => userId !== keepUserId).forEach((userId) => unsavedHistory.delete(userId));
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(STORAGE_KEY_PREFIX) && key !== chatHistoryKey(keepUserId))
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    // Sin acceso al almacenamiento no hay historial guardado que borrar.
  }
}
