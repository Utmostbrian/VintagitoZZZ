import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { expectFadesOut, stubExitAnimation } from '@/test/exitAnimation';
import { Modal } from './Modal';
import { Presence } from './Presence';

function Editor({ item }) {
  return (
    <>
      <button type="button">Editar</button>
      <Presence when={item}>
        {(shown) => (
          <Modal open onClose={() => {}} title={`Editar ${shown}`}>
            <input aria-label="Nombre" defaultValue={shown} />
          </Modal>
        )}
      </Presence>
    </>
  );
}

const dialogNamed = (name) => screen.getByRole('dialog', { name, hidden: true });

describe('Presence', () => {
  it('al cerrar deja la ventana con su último contenido hasta que termina el fundido', async () => {
    const exit = stubExitAnimation();
    const { rerender } = render(<Editor item="Camisa" />);
    rerender(<Editor item={null} />);
    await expectFadesOut(dialogNamed('Editar Camisa').parentElement, exit);
  });

  it('devuelve el foco al disparador apenas empieza la salida', () => {
    stubExitAnimation();
    const { rerender } = render(<Editor item={null} />);
    const opener = screen.getByRole('button', { name: 'Editar' });
    opener.focus();
    rerender(<Editor item="Camisa" />);
    expect(opener).not.toHaveFocus();
    rerender(<Editor item={null} />);
    expect(opener).toHaveFocus();
  });

  it('un índice 0 cuenta como abierto', () => {
    render(<Editor item={0} />);
    expect(dialogNamed('Editar 0')).toBeInTheDocument();
  });

  it('si vuelve a abrirse durante la salida monta la ventana de nuevo, sin lo escrito antes', async () => {
    const exit = stubExitAnimation();
    const { rerender } = render(<Editor item="Camisa" />);
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Borrador' } });
    rerender(<Editor item={null} />);
    rerender(<Editor item="Camisa" />);
    await exit.finish();
    expect(screen.getByLabelText('Nombre')).toHaveValue('Camisa');
    expect(dialogNamed('Editar Camisa').parentElement).not.toHaveAttribute('data-closing');
  });

  it('sin animaciones en el navegador desmonta en el mismo render', () => {
    const { rerender } = render(<Editor item="Camisa" />);
    rerender(<Editor item={null} />);
    expect(screen.queryByRole('dialog', { hidden: true })).toBeNull();
  });
});
