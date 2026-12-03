import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { listenToHorizontalWheel } from '@/lib/horizontalWheel';
import { useCoverCollections } from './useCoverCollections';

// Las páginas del menú antes de «Colecciones»; «Redes sociales» es una sección del inicio, no una página.
const MENU_PAGES = ['/', '/catalogo'];

const isOpenDialog = () => document.querySelector('[aria-modal="true"]') !== null;

function scrollsSideways(target) {
  for (let element = target; element instanceof Element; element = element.parentElement) {
    const { overflowX } = getComputedStyle(element);
    if ((overflowX === 'auto' || overflowX === 'scroll') && element.scrollWidth > element.clientWidth) return true;
  }
  return false;
}

/**
 * Dos dedos en el trackpad pasan a la página vecina del menú (Inicio, Catálogo y cada colección de la lista), como pasar
 * pantallas en una app (pedido del 03/12/2026). El gesto queda para el navegador fuera del menú, en sus extremos, con
 * una ventana abierta y sobre lo que ya lo usa: los carruseles y lo que se desplaza de lado.
 */
export function SwipeBetweenPages() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const collections = useCoverCollections();
  const pages = [...MENU_PAGES, ...collections.map((style) => `/colecciones/${style.slug}`)];
  const current = pages.indexOf(pathname);
  const neighbourPage = (direction) => (current === -1 ? undefined : pages[current + direction]);

  // El listener vive mientras dure el layout: si se recreara al cambiar de página, la inercia del mismo gesto pasaría otra.
  const latestNeighbourPage = useRef(neighbourPage);
  useLayoutEffect(() => {
    latestNeighbourPage.current = neighbourPage;
  });

  useEffect(() => {
    return listenToHorizontalWheel(window, {
      accepts: (event, direction) =>
        !event.defaultPrevented &&
        !isOpenDialog() &&
        !scrollsSideways(event.target) &&
        latestNeighbourPage.current(direction) !== undefined,
      onSwipe: (direction) => navigate(latestNeighbourPage.current(direction)),
    });
  }, [navigate]);

  return null;
}
