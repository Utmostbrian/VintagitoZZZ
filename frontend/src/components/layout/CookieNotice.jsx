import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { hasAnsweredAnalyticsConsent, saveAnalyticsConsent } from '@/lib/analytics';

/** Aviso de cookies: la analítica (GA4 y registro propio) solo corre después de aceptarlo (RNF-07). */
export function CookieNotice() {
  const [answered, setAnswered] = useState(hasAnsweredAnalyticsConsent);
  if (answered) return null;

  const answer = (accepted) => {
    saveAnalyticsConsent(accepted);
    setAnswered(true);
  };

  return (
    <section
      aria-label="Aviso de cookies"
      className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-3xl flex-col gap-4 rounded-(--radius-card) bg-ink p-5 text-paper shadow-float sm:flex-row sm:items-center"
    >
      <p className="flex-1 text-base">
        Usamos cookies para medir las visitas y mejorar la tienda. Solo se activan si las aceptas.
      </p>
      <div className="flex gap-3">
        <Button variant="ghostOnDark" onClick={() => answer(false)}>
          Rechazar
        </Button>
        <Button variant="inverse" onClick={() => answer(true)}>
          Aceptar
        </Button>
      </div>
    </section>
  );
}
