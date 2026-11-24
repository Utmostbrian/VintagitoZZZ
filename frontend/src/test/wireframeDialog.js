import { expect } from 'vitest';

/** Desde lg la ventana se ancla a los bordes izquierdo, derecho y superior de su rect en el SVG de 1440 px. */
export function expectWireframePlacement(dialog, { left, right, top, height }) {
  expect(dialog).toHaveClass(
    'lg:absolute',
    `lg:[--dialog-left:${left}px]`,
    `lg:[--dialog-right:${right}px]`,
    `lg:[--dialog-top:${top}px]`,
    `lg:[--dialog-height:${height}px]`,
  );
  expect(dialog.className).not.toMatch(/wf-dialog-cx|translate-y/);
}
