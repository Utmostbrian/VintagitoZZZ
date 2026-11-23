const STORAGE_KEY_PREFIX = 'vintagitozzz:chat-ia';

/**
 * Historial del Chat IA en el navegador (TRD v1.4 4.4: el endpoint no guarda conversaciones).
 * Trae cifras que solo ve el administrador, por eso va por usuario y no sobrevive a su sesión.
 */
export const chatHistoryKey = (userId) => `${STORAGE_KEY_PREFIX}:${userId}`;

export function readChatHistory(userId) {
  try {
    const stored = JSON.parse(localStorage.getItem(chatHistoryKey(userId)));
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

export function writeChatHistory(userId, conversations) {
  try {
    if (conversations.length) localStorage.setItem(chatHistoryKey(userId), JSON.stringify(conversations));
    else localStorage.removeItem(chatHistoryKey(userId));
  } catch {
    // Almacenamiento bloqueado (modo privado): el historial dura lo que la pestaña.
  }
}

/** Borra el historial de todos los usuarios salvo el de `keepUserId`; sin él, el de todos. */
export function clearChatHistory(keepUserId) {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith(STORAGE_KEY_PREFIX) && key !== chatHistoryKey(keepUserId))
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    // Sin acceso al almacenamiento no hay historial guardado que borrar.
  }
}
