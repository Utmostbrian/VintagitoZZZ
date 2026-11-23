import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const ToastContext = createContext(null);
const TOAST_DURATION_MS = 5000;

/** Avisos breves anunciados con aria-live (RNF-04), p. ej. una prenda retirada del carrito. */
export function ToastProvider({ children }) {
  const [messages, setMessages] = useState([]);

  const notify = useCallback((text) => {
    const id = crypto.randomUUID();
    setMessages((current) => [...current, { id, text }]);
    setTimeout(() => setMessages((current) => current.filter((message) => message.id !== id)), TOAST_DURATION_MS);
  }, []);

  const value = useMemo(() => ({ notify }), [notify]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-60 flex flex-col items-center gap-2">
        {messages.map((message) => (
          <p key={message.id} className="rounded-full bg-ink px-5 py-3 text-center text-sm text-paper shadow-float">
            {message.text}
          </p>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
