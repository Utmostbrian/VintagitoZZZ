import { act } from '@testing-library/react';
import { expect, onTestFinished } from 'vitest';

/**
 * jsdom no anima: este doble da a cada elemento una salida que termina cuando el test llama `finish`, sin relojes
 * reales. Se retira al terminar el test que lo pidió.
 */
export function stubExitAnimation() {
  let resolveExit;
  const finished = new Promise((resolve) => {
    resolveExit = resolve;
  });
  Element.prototype.getAnimations = () => [{ finished }];
  onTestFinished(() => {
    delete Element.prototype.getAnimations;
  });
  return { finish: () => act(async () => resolveExit()) };
}

/** Salida común de ventanas y desplegables: se desvanece marcado e inerte y deja el DOM al terminar la transición. */
export async function expectFadesOut(element, exit) {
  expect(element).toHaveAttribute('data-closing');
  expect(element).toHaveAttribute('inert');
  expect(element).toHaveClass('starting:opacity-0', 'data-closing:opacity-0');
  await exit.finish();
  expect(element).not.toBeInTheDocument();
}
