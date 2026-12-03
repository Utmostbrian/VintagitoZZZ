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
