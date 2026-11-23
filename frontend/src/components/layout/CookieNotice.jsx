import { useLayoutEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { hasAnsweredAnalyticsConsent, saveAnalyticsConsent } from '@/lib/analytics';

const NOTICE_SPACE_PROPERTY = '--cookie-notice-space';

/**
 * Publica en la raíz cuánto del pie de la ventana tapa el aviso, para que theme.css reserve ese
 * espacio y el control con foco nunca quede debajo (WCAG 2.4.11, técnica C43 con scroll-padding).
 */
function useReservedBottomSpace(noticeRef, visible) {
  useLayoutEffect(() => {
    const notice = noticeRef.current;
    if (!visible || !notice) return undefined;
    const root = document.documentElement;
    const publish = () => root.style.setProperty(NOTICE_SPACE_PROPERTY, `${window.innerHeight - notice.getBoundingClientRect().top}px`);
    publish();
    window.addEventListener('resize', publish);
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(publish) : null;
    observer?.observe(notice);
    return () => {
      window.removeEventListener('resize', publish);
      observer?.disconnect();
      root.style.removeProperty(NOTICE_SPACE_PROPERTY);
    };
  }, [noticeRef, visible]);
}

/** Aviso de cookies: la analítica (GA4 y registro propio) solo corre después de aceptarlo (RNF-07). */
export function CookieNotice() {
  const [answered, setAnswered] = useState(hasAnsweredAnalyticsConsent);
  const noticeRef = useRef(null);
  useReservedBottomSpace(noticeRef, !answered);
  if (answered) return null;

  const answer = (accepted) => {
    saveAnalyticsConsent(accepted);
    setAnswered(true);
  };

  return (
    <section
      ref={noticeRef}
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
