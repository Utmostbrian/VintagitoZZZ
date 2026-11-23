import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearChatHistory, readChatHistory, updateChatHistory } from './chatHistory';

const conversation = { id: 'c-1', titulo: '¿Cuánto vendí?', actualizada: '2026-11-23T10:00:00.000Z', mensajes: [] };

function blockStorage() {
  const blocked = () => {
    throw new DOMException('Almacenamiento bloqueado', 'SecurityError');
  };
  for (const method of ['getItem', 'setItem', 'removeItem']) vi.spyOn(Storage.prototype, method).mockImplementation(blocked);
}

afterEach(() => {
  vi.restoreAllMocks();
  clearChatHistory();
});

describe('historial del Chat IA con el almacenamiento bloqueado', () => {
  it('conserva las conversaciones en memoria mientras dure la pestaña', () => {
    blockStorage();
    updateChatHistory('u-1', (current) => [conversation, ...current]);
    expect(readChatHistory('u-1')).toEqual([conversation]);
    expect(readChatHistory('u-2')).toEqual([]);
  });

  it('al cerrar sesión también borra lo que quedó en memoria', () => {
    blockStorage();
    updateChatHistory('u-1', (current) => [conversation, ...current]);
    clearChatHistory();
    expect(readChatHistory('u-1')).toEqual([]);
  });
});
