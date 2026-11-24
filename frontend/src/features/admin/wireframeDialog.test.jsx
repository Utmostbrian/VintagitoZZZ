import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Modal } from '@/components/ui/Modal';
import { WIREFRAME_DIALOG_FRAME } from './wireframeDialog';

const MODAL_BOX_MAX_HEIGHT = 'sm:max-h-[var(--modal-max-height,calc(var(--viewport-height)-128px))]';
const FRAME_MAX_HEIGHT = 'lg:[--modal-max-height:calc(var(--viewport-height)_-_var(--dialog-offset-top)_-_var(--dialog-gap))]';

describe('WIREFRAME_DIALOG_FRAME', () => {
  // En ventanas bajas el tope de 128 px de la caja dejaba aire vacío bajo el diálogo ya subido.
  it('la caja toma el alto máximo del marco anclado y no el tope de 128 px', () => {
    render(<Modal open onClose={vi.fn()} title="Añadir producto" classNames={{ frame: WIREFRAME_DIALOG_FRAME }} />);
    const dialog = screen.getByRole('dialog', { name: 'Añadir producto' });
    expect(dialog).toHaveClass(FRAME_MAX_HEIGHT);
    expect(dialog.className).not.toMatch(/lg:max-h-/);
    expect(dialog.firstElementChild).toHaveClass(MODAL_BOX_MAX_HEIGHT);
  });
});
