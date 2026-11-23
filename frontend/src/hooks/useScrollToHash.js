import { useEffect } from 'react';
import { useLocation } from 'react-router';

const decodeHash = (hash) => {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return '';
  }
};

/**
 * Baja a la sección del fragmento (/#colecciones) en cada navegación. Espera a que aparezca porque
 * la página de destino se descarga aparte y el desplazamiento propio del router ya pasó.
 */
export function useScrollToHash() {
  const { hash, key } = useLocation();
  useEffect(() => {
    const id = decodeHash(hash);
    if (!id) return undefined;
    const scrollToTarget = () => {
      const target = document.getElementById(id);
      target?.scrollIntoView();
      return Boolean(target);
    };
    if (scrollToTarget()) return undefined;
    const observer = new MutationObserver(() => scrollToTarget() && observer.disconnect());
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [hash, key]);
}
