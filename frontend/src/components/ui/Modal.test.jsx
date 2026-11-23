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

  it('nombra el diálogo solo para lectores de pantalla: el wireframe no tiene título visible', () => {
    const { dialog } = renderModal();
    expect(within(dialog).getByRole('heading', { name: 'Ficha' })).toHaveClass('sr-only');
  });

  it('solo la pata y la cruz reciben el clic: la caja transparente del botón no tapa el contenido', () => {
    const { dialog } = renderModal();
    const close = within(dialog).getByRole('button', { name: 'Cerrar' });
    expect(close).toHaveClass('pointer-events-none');
    close.querySelectorAll('svg > g').forEach((group) => expect(group).toHaveClass('pointer-events-auto'));
  });

  it('cierra con Escape', async () => {
    const { onClose } = renderModal();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });
});
