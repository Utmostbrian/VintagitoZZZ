import { act, render, screen } from '@testing-library/react';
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
