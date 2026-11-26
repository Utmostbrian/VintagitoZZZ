import { expect } from 'vitest';

/** Desde lg la ventana conserva el ancho y el alto de su rect en el SVG de 1440 px y va centrada. */
export function expectWireframePlacement(dialog, { left, right, height }) {
  expect(dialog).toHaveClass(
    'lg:absolute',
    `lg:[--dialog-left:${left}px]`,
    `lg:[--dialog-right:${right}px]`,
    `lg:[--dialog-height:${height}px]`,
  );
  expect(dialog.className).not.toMatch(/translate-y/);
}
