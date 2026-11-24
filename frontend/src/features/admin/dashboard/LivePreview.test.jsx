import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LivePreview } from './LivePreview';

let reportSize;

function stubResizeObserver() {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback) {
        reportSize = (width, height) => callback([{ contentRect: { width, height } }]);
      }
      observe() {}
      disconnect() {}
    },
  );
}

afterEach(() => vi.unstubAllGlobals());

describe('LivePreview (wireframe 01 · Inicio)', () => {
  it('en escritorio muestra la tienda a 1440 px reducida al ancho del recuadro, como la captura del wireframe', () => {
    stubResizeObserver();
    render(<LivePreview />);
    act(() => reportSize(1082, 559));
    const frame = screen.getByTitle('Vista en vivo de la tienda');

    expect(frame.style.width).toBe('1440px');
    expect(frame.style.transform).toBe(`scale(${1082 / 1440})`);
    expect(parseFloat(frame.style.height)).toBeCloseTo(559 / (1082 / 1440));
  });

  it('en teléfono deja la tienda a su ancho natural, sin reducirla', () => {
    stubResizeObserver();
    render(<LivePreview />);
    act(() => reportSize(320, 420));
    const frame = screen.getByTitle('Vista en vivo de la tienda');

    expect(frame.style.transform).toBe('');
    expect(frame.style.width).toBe('');
  });
});

const STORE = { clientHeight: 500, scrollHeight: 2000 };
const LINE_STEP = 40;
let storeGrew;

/** Monta la vista en vivo con una tienda de 2000 px de alto vista por una ventana de 500 px y simula su carga. */
function loadStore() {
  render(<LivePreview />);
  const frame = screen.getByTitle('Vista en vivo de la tienda');
  const view = frame.contentWindow;
  const store = frame.contentDocument;
  // jsdom no carga la tienda: el documento del iframe llega vacío y el test le pone su <html>.
  const root = store.documentElement ?? store.appendChild(store.createElement('html'));
  const body = store.body ?? root.appendChild(store.createElement('body'));
  storeGrew = undefined;
  view.ResizeObserver = class {
    constructor(callback) {
      this.callback = callback;
    }
    // Solo hay aviso de crecimiento si la barra observa el documento de la tienda.
    observe(target) {
      if (target === root) storeGrew = this.callback;
    }
    disconnect() {}
  };
  Object.defineProperties(root, {
    clientHeight: { value: STORE.clientHeight },
    scrollHeight: { value: STORE.scrollHeight, writable: true },
    scrollTop: { value: 0, writable: true },
    // jsdom no desplaza: scrollTo solo guarda la posición pedida.
    scrollTo: { value: ({ top }) => (root.scrollTop = top) },
  });
  fireEvent.load(frame);
  const scrollbar = screen.getByRole('scrollbar', { name: 'Desplazamiento de la vista en vivo' });
  const [arrowUp, track, arrowDown] = scrollbar.children;
  return { frame, view, root, body, scrollbar, arrowUp, track, arrowDown, thumb: track.firstElementChild };
}

function stubRect(element, top, height) {
  element.getBoundingClientRect = () => ({ top, bottom: top + height, height });
}

describe('LivePreview: barra de desplazamiento del wireframe 01 · Inicio', () => {
  it('controla el iframe de la tienda y su pulgar mide la parte visible del documento', () => {
    const { frame, scrollbar, thumb } = loadStore();

    expect(scrollbar).toHaveAttribute('aria-controls', frame.id);
    expect(scrollbar).toHaveAttribute('aria-orientation', 'vertical');
    expect(scrollbar).toHaveAttribute('aria-valuenow', '0');
    expect(thumb.style.height).toBe('25%');
    expect(thumb.style.top).toBe('0%');
  });

  it('sigue el scroll que el usuario hace con la rueda dentro de la tienda', () => {
    const { view, root, scrollbar, thumb } = loadStore();

    root.scrollTop = 750;
    fireEvent.scroll(view);

    expect(scrollbar).toHaveAttribute('aria-valuenow', '50');
    expect(thumb.style.top).toBe('37.5%');
  });

  it('se maneja con teclado: flechas, página y extremos', () => {
    const { root, scrollbar } = loadStore();

    fireEvent.keyDown(scrollbar, { key: 'ArrowDown' });
    expect(root.scrollTop).toBe(LINE_STEP);
    fireEvent.keyDown(scrollbar, { key: 'PageDown' });
    expect(root.scrollTop).toBe(LINE_STEP + STORE.clientHeight);
    fireEvent.keyDown(scrollbar, { key: 'ArrowUp' });
    expect(root.scrollTop).toBe(STORE.clientHeight);
    fireEvent.keyDown(scrollbar, { key: 'End' });
    expect(root.scrollTop).toBe(STORE.scrollHeight - STORE.clientHeight);
    fireEvent.keyDown(scrollbar, { key: 'Home' });
    expect(root.scrollTop).toBe(0);
  });

  it('las flechas dibujadas mueven la tienda una línea', () => {
    const { root, arrowUp, arrowDown } = loadStore();

    fireEvent.pointerDown(arrowDown);
    fireEvent.pointerDown(arrowDown);
    fireEvent.pointerDown(arrowUp);

    expect(root.scrollTop).toBe(LINE_STEP);
  });

  it('un clic en el carril bajo el pulgar avanza una página', () => {
    const { root, track, thumb } = loadStore();
    stubRect(thumb, 100, 100);

    fireEvent.pointerDown(track, { clientY: 300 });

    expect(root.scrollTop).toBe(STORE.clientHeight);
  });

  it('arrastrar el pulgar mueve la tienda en proporción al carril', () => {
    const { root, track, thumb } = loadStore();
    stubRect(track, 0, 400);
    stubRect(thumb, 0, 100);
    thumb.setPointerCapture = () => {};

    fireEvent.pointerDown(thumb, { clientY: 10, pointerId: 1 });
    fireEvent.pointerMove(thumb, { clientY: 40, pointerId: 1 });

    // 30 px de un recorrido libre de 300 px son el 10 % de los 1500 px que se pueden desplazar.
    expect(root.scrollTop).toBe(150);
  });

  it('la rueda sobre la barra desplaza la tienda', () => {
    const { root, scrollbar } = loadStore();

    fireEvent.wheel(scrollbar, { deltaY: 120 });

    expect(root.scrollTop).toBe(120);
  });

  it('el pulgar se ajusta cuando el documento de la tienda crece al cargar imágenes', () => {
    const { root, thumb } = loadStore();

    root.scrollHeight = 4000;
    act(() => storeGrew());

    expect(thumb.style.height).toBe('12.5%');
  });

  it('el pulgar se ajusta cuando la ventana de la tienda cambia de tamaño', () => {
    const { view, root, thumb } = loadStore();

    root.scrollHeight = 1000;
    fireEvent(view, new view.Event('resize'));

    expect(thumb.style.height).toBe('50%');
  });

  it('con un modal abierto en la tienda (desplazamiento bloqueado) la barra no la mueve y oculta el pulgar', async () => {
    const { root, body, scrollbar, arrowUp, track, arrowDown, thumb } = loadStore();
    stubRect(track, 0, 400);
    stubRect(thumb, 0, 100);
    thumb.setPointerCapture = () => {};

    body.style.overflow = 'hidden';
    fireEvent.wheel(scrollbar, { deltaY: 120 });
    fireEvent.keyDown(scrollbar, { key: 'PageDown' });
    fireEvent.keyDown(scrollbar, { key: 'End' });
    fireEvent.pointerDown(arrowDown);
    fireEvent.pointerDown(track, { clientY: 300 });
    fireEvent.pointerDown(thumb, { clientY: 10, pointerId: 1 });
    fireEvent.pointerMove(thumb, { clientY: 40, pointerId: 1 });
    expect(root.scrollTop).toBe(0);

    await waitFor(() => expect(track.firstElementChild).toBeNull());
    root.scrollTop = 750;
    fireEvent.keyDown(scrollbar, { key: 'Home' });
    fireEvent.pointerDown(arrowUp);
    expect(root.scrollTop).toBe(750);
  });

  it('tras «Actualizar» suelta la tienda descartada hasta que carga la nueva: sin pulgar y sin moverla', () => {
    const { view, root, scrollbar, track, arrowDown } = loadStore();
    root.scrollTop = 750;
    fireEvent.scroll(view);

    fireEvent.click(screen.getByRole('button', { name: 'Actualizar' }));
    fireEvent.wheel(scrollbar, { deltaY: 120 });
    fireEvent.keyDown(scrollbar, { key: 'PageDown' });
    fireEvent.keyDown(scrollbar, { key: 'End' });
    fireEvent.pointerDown(arrowDown);

    expect(root.scrollTop).toBe(750);
    expect(track.firstElementChild).toBeNull();
    expect(scrollbar).toHaveAttribute('aria-valuenow', '0');
  });
});
