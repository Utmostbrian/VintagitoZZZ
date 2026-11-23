import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Modal } from './Modal';

const renderModal = (props = {}) => {
  const onClose = vi.fn();
  render(
    <Modal open onClose={onClose} title="Ficha" {...props}>
      <button type="button">Llevar al Carrito</button>
    </Modal>,
  );
  return { onClose, dialog: screen.getByRole('dialog', { name: 'Ficha' }) };
};

function NestedModals({ innerOpen }) {
  return (
    <>
      <Modal open onClose={vi.fn()} title="Prenda" />
      <Modal open={innerOpen} onClose={vi.fn()} title="Colección" />
    </>
  );
}

describe('Modal', () => {
  it('cierra con la huella de la esquina, que lleva la pata del equipo UI (wireframe Ventana emergente)', async () => {
    const { onClose, dialog } = renderModal();
    const close = within(dialog).getByRole('button', { name: 'Cerrar' });
    expect(close.querySelector('image')).toHaveAttribute('href', '/assets/mascot/pata.webp');
    await userEvent.click(close);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('pone el foco en la huella al abrir y lo mantiene dentro del diálogo (RNF-04)', async () => {
    const { dialog } = renderModal();
    const close = within(dialog).getByRole('button', { name: 'Cerrar' });
    expect(close).toHaveFocus();
    await userEvent.tab();
    expect(within(dialog).getByRole('button', { name: 'Llevar al Carrito' })).toHaveFocus();
    await userEvent.tab();
    expect(close).toHaveFocus();
  });

  it('cierra con Escape', async () => {
    const { onClose } = renderModal();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('cerrar un modal encima de otro mantiene bloqueado el scroll de la página', () => {
    const { rerender, unmount } = render(<NestedModals innerOpen />);
    rerender(<NestedModals innerOpen={false} />);
    expect(document.body.style.overflow).toBe('hidden');
    unmount();
    expect(document.body.style.overflow).toBe('');
  });

  it('frameClassName fija el marco con la medida del diálogo de su wireframe en vez del tamaño genérico', () => {
    const { dialog } = renderModal({ size: 'sm', frameClassName: 'sm:max-w-[491px]' });
    expect(dialog).toHaveClass('sm:max-w-[491px]');
    expect(dialog).not.toHaveClass('max-w-lg');
  });

  it('sin huella cuando el wireframe del diálogo no la dibuja: sigue cerrando con Escape', async () => {
    const { onClose, dialog } = renderModal({ showClose: false });
    expect(within(dialog).queryByRole('button', { name: 'Cerrar' })).not.toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Llevar al Carrito' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });
});
