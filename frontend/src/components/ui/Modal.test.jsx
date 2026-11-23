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

  it('sin huella cuando el wireframe no la dibuja: el foco va al primer control (Ventana guardar)', () => {
    const { dialog } = renderModal({ hideClose: true });
    expect(within(dialog).queryByRole('button', { name: 'Cerrar' })).toBeNull();
    expect(within(dialog).getByRole('button', { name: 'Llevar al Carrito' })).toHaveFocus();
  });

  it('acepta las medidas de cada ventana sin cambiar su comportamiento', () => {
    const { dialog } = renderModal({ classNames: { frame: 'max-w-[923px]', title: 'text-lg', backdrop: 'lg:pl-72' } });
    expect(dialog).toHaveClass('max-w-[923px]');
    expect(within(dialog).getByRole('heading', { name: 'Ficha' })).toHaveClass('text-lg');
    expect(dialog.parentElement).toHaveClass('lg:pl-72');
  });
});
