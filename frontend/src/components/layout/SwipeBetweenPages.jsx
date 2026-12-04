import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { SMOOTH_SCROLL_STATE } from '@/hooks/useScrollToHash';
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
 * Dos dedos en el trackpad, como pasar pantallas en una app (pedido del 03/12/2026): hacia la izquierda, la página
 * siguiente del menú (Inicio, Catálogo y cada colección de la lista); hacia la derecha, se retrocede a la pantalla de la
 * que vino, o a la anterior del menú si la visita empezó ahí. Sin página a la que ir el gesto queda para el navegador, y
 * también con una ventana abierta y sobre lo que ya lo usa: los carruseles y lo que se desplaza de lado.
 */
export function SwipeBetweenPages() {
  const { pathname, key } = useLocation();
  const navigate = useNavigate();
  const collections = useCoverCollections();
  const pages = [...MENU_PAGES, ...collections.map((style) => `/colecciones/${style.slug}`)];
  const current = pages.indexOf(pathname);
  const neighbourPage = (direction) => (current === -1 ? undefined : pages[current + direction]);
  // React Router marca con la clave «default» la primera pantalla de la visita: antes de ella no hay a dónde volver.
  const cameFromAnotherScreen = key !== 'default';
  const destination = (direction) => (direction < 0 && cameFromAnotherScreen ? -1 : neighbourPage(direction));

  // El listener vive mientras dure el layout: si se recreara al cambiar de página, la inercia del mismo gesto pasaría otra.
  const latestDestination = useRef(destination);
  useLayoutEffect(() => {
    latestDestination.current = destination;
  });

  useEffect(() => {
    return listenToHorizontalWheel(window, {
      accepts: (event, direction) =>
        !event.defaultPrevented &&
        !isOpenDialog() &&
        !scrollsSideways(event.target) &&
        latestDestination.current(direction) !== undefined,
      onSwipe: (direction) => {
        const page = latestDestination.current(direction);
        // Atrás (-1) recupera la altura en que se dejó la pantalla; una página nueva sube animada al inicio, como el menú.
        if (page === -1) navigate(-1);
        else navigate(page, { state: SMOOTH_SCROLL_STATE });
      },
    });
  }, [navigate]);

  return null;
}
