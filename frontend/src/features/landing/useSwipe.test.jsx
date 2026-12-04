import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useSwipe } from './useSwipe';

function SwipeArea({ onSwipe }) {
  return (
    <div data-testid="area" {...useSwipe(onSwipe)}>
      tarjetas
    </div>
  );
}

// Lo que manda el trackpad de macOS en un deslizamiento con dos dedos: varios eventos seguidos y luego la inercia.
const wheelGesture = (area, deltas) => deltas.map((deltaX) => fireEvent.wheel(area, { deltaX, deltaY: 0 }));

describe('useSwipe con el gesto de dos dedos del trackpad', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('un gesto con inercia avanza una sola tarjeta, en el sentido de los dedos', () => {
    const onSwipe = vi.fn();
    render(<SwipeArea onSwipe={onSwipe} />);
    const area = screen.getByTestId('area');

    wheelGesture(area, [12, 20, 25, 18, 9, 4, 2, 1]);
    expect(onSwipe).toHaveBeenCalledTimes(1);
    expect(onSwipe).toHaveBeenLastCalledWith(1);

    act(() => vi.advanceTimersByTime(500));
    wheelGesture(area, [-15, -25, -10]);
    expect(onSwipe).toHaveBeenCalledTimes(2);
    expect(onSwipe).toHaveBeenLastCalledWith(-1);
  });

  // Eventos a 60 Hz con su hora, como los manda el trackpad: [deltaX, ms].
  const wheelAt = (area, events) =>
    events.forEach(([deltaX, time]) => {
      const event = new WheelEvent('wheel', { deltaX, deltaY: 0, bubbles: true, cancelable: true });
      Object.defineProperty(event, 'timeStamp', { value: time });
      fireEvent(area, event);
    });
  const every16ms = (deltas, start = 0) => deltas.map((deltaX, index) => [deltaX, start + index * 16]);

  it('se puede deslizar varias veces seguidas: el gesto nuevo cuenta aunque la inercia del anterior siga llegando', () => {
    const onSwipe = vi.fn();
    render(<SwipeArea onSwipe={onSwipe} />);

    // Tres gestos sin pausa entre ellos: los dedos vuelven a tocar el trackpad mientras la inercia frena.
    wheelAt(screen.getByTestId('area'), every16ms([12, 20, 25, 18, 12, 8, 5, 3, 9, 18, 26, 14, 9, 6, 4, 10, 22, 30]));
    expect(onSwipe.mock.calls).toEqual([[1], [1], [1]]);
  });

  it('al cambiar de sentido en plena inercia, el gesto nuevo va hacia el otro lado', () => {
    const onSwipe = vi.fn();
    render(<SwipeArea onSwipe={onSwipe} />);

    wheelAt(screen.getByTestId('area'), every16ms([12, 20, 25, 18, 9, 5, -3, -10, -20, -25]));
    expect(onSwipe.mock.calls).toEqual([[1], [-1]]);
  });

  it('la inercia con eventos agrupados por el navegador no pasa otra tarjeta', () => {
    const onSwipe = vi.fn();
    render(<SwipeArea onSwipe={onSwipe} />);

    // Con la página ocupada el navegador junta dos eventos en uno: el doble de recorrido en el doble de tiempo.
    wheelAt(screen.getByTestId('area'), [...every16ms([12, 20, 25, 18, 12, 8]), [12, 112], ...every16ms([5, 4, 3, 2, 2, 1], 128)]);
    expect(onSwipe).toHaveBeenCalledTimes(1);
  });

  it('un roce corto no cambia de tarjeta', () => {
    const onSwipe = vi.fn();
    render(<SwipeArea onSwipe={onSwipe} />);

    wheelGesture(screen.getByTestId('area'), [5, 6, 4]);
    expect(onSwipe).not.toHaveBeenCalled();
  });

  it('el gesto horizontal no llega al navegador (atrás/adelante) y el vertical sigue desplazando la página', () => {
    const onSwipe = vi.fn();
    render(<SwipeArea onSwipe={onSwipe} />);
    const area = screen.getByTestId('area');

    expect(fireEvent.wheel(area, { deltaX: 40, deltaY: 3 })).toBe(false);
    expect(fireEvent.wheel(area, { deltaX: 3, deltaY: 40 })).toBe(true);
    expect(onSwipe).toHaveBeenCalledTimes(1);
  });
});
