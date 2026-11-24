import { useEffect, useRef } from 'react';

// Cierra un desplegable al tocar o enfocar fuera de él; Escape además devuelve el foco al control que lo abre.
export function useDismiss(open, close, toggleRef) {
  const containerRef = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const closeOutside = (event) => {
      if (!containerRef.current?.contains(event.target)) close();
    };
    const closeOnEscape = (event) => {
      if (event.key !== 'Escape') return;
      close();
      toggleRef.current?.focus();
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [open, close, toggleRef]);
  return containerRef;
}
