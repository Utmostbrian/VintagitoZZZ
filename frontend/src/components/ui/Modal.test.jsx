import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { stubExitAnimation } from '@/test/exitAnimation';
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

function ModalWithOpener() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Abrir
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Ficha" />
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

  it('la cruz de la huella es la X a mano del equipo UI con la caja que dibuja el wireframe', () => {
    const { dialog } = renderModal();
    const close = within(dialog).getByRole('button', { name: 'Cerrar' });
    const cross = close.querySelector('image[href="/assets/mascot/fokin-x.svg"]');
    expect(cross).toHaveAttribute('x', '1204.55');
    expect(cross).toHaveAttribute('y', '908.61');
    expect(cross).toHaveAttribute('width', '52.88');
    expect(cross).toHaveAttribute('height', '52.88');
    expect(close.querySelector('path')).toBeNull();
  });

  it('la cruz se pinta en blanco con un filtro SVG propio de cada huella, no con la clase invert que WebKit ignora', () => {
    render(<NestedModals innerOpen />);
    const crosses = screen
      .getAllByRole('button', { name: 'Cerrar' })
      .map((button) => button.querySelector('image[href="/assets/mascot/fokin-x.svg"]'))
      .filter(Boolean);
    expect(crosses).toHaveLength(2);
    const filterIds = crosses.map((cross) => {
      expect(cross).not.toHaveClass('invert');
      const filterId = cross.getAttribute('filter').match(/^url\(#(.+)\)$/)[1];
      const filter = cross.ownerSVGElement.querySelector(`filter[id="${filterId}"]`);
      expect(filter.querySelector('feColorMatrix')).toHaveAttribute('values', '0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0');
      return filterId;
    });
    expect(new Set(filterIds).size).toBe(2);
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

  it('sin huella cuando el wireframe no la dibuja: el foco va al primer control (Ventana guardar)', async () => {
    const { onClose, dialog } = renderModal({ hideClose: true });
    expect(within(dialog).queryByRole('button', { name: 'Cerrar' })).toBeNull();
    expect(within(dialog).getByRole('button', { name: 'Llevar al Carrito' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('las medidas de cada ventana reemplazan las de la tarjeta de 1076 px y el título se ve con su estilo', () => {
    const { dialog } = renderModal({
      classNames: { frame: 'max-w-[923px]', box: 'sm:rounded-[28.5px]', title: 'text-lg' },
    });
    expect(dialog).toHaveClass('max-w-[923px]');
    expect(dialog).not.toHaveClass('max-w-[1079px]');
    const box = dialog.firstElementChild;
    expect(box).toHaveClass('sm:rounded-[28.5px]');
    expect(box).not.toHaveClass('sm:rounded-(--radius-modal)');
    expect(box).toHaveClass('sm:max-h-[var(--modal-max-height,calc(var(--viewport-height)-128px))]');
    const heading = within(dialog).getByRole('heading', { name: 'Ficha' });
    expect(heading).toHaveClass('text-lg');
    expect(heading).not.toHaveClass('sr-only');
  });

  // Los márgenes del marco se miden desde el borde del fondo: sin padding lateral, son la distancia al borde de la ventana.
  it('desde lg el fondo no lleva padding lateral', () => {
    const { dialog } = renderModal();
    expect(dialog.parentElement).toHaveClass('lg:px-0');
  });

  // Ventana emergente: la tarjeta de 1076 px empieza en x 184 y termina a 177 px del borde derecho del SVG de 1440.
  it('el marco es relativo y por defecto guarda los márgenes del wireframe sin centrarse como caja fija', () => {
    const { dialog } = renderModal();
    expect(dialog).toHaveClass('relative', 'lg:ml-[184px]', 'lg:mr-[177px]', 'lg:w-auto', 'lg:min-w-0', 'lg:flex-1', 'lg:self-start');
    expect(dialog.className).not.toMatch(/max-w-\[1079px\]|wf-dialog/);
  });
  it('cerrar un modal encima de otro mantiene bloqueado el scroll de la página', () => {
    const { rerender, unmount } = render(<NestedModals innerOpen />);
    rerender(<NestedModals innerOpen={false} />);
    expect(document.body.style.overflow).toBe('hidden');
    unmount();
    expect(document.body.style.overflow).toBe('');
  });

  // Animaciones suaves (24/11/2026): el fondo se desvanece al cerrar sin retrasar la vuelta del foco (RNF-04).
  it('al cerrar se desvanece inerte, con el foco ya de vuelta en el control que la abrió', async () => {
    const exit = stubExitAnimation();
    render(<ModalWithOpener />);
    const opener = screen.getByRole('button', { name: 'Abrir' });
    await userEvent.click(opener);
    await userEvent.keyboard('{Escape}');
    const overlay = screen.getByRole('dialog', { hidden: true }).parentElement;
    expect(overlay).toHaveAttribute('data-closing');
    expect(overlay).toHaveAttribute('inert');
    expect(opener).toHaveFocus();
    await exit.finish();
    expect(screen.queryByRole('dialog', { hidden: true })).toBeNull();
  });

  // El desplazamiento va en la tarjeta interior: el marco del diálogo no lleva translate (anclaje del wireframe).
  it('el fondo y la tarjeta entran y salen solo con opacidad y desplazamiento', () => {
    const { dialog } = renderModal();
    expect(dialog.parentElement).toHaveClass('transition-opacity', 'starting:opacity-0', 'data-closing:opacity-0');
    expect(dialog).not.toHaveClass('starting:translate-y-2');
    expect(dialog.firstElementChild).toHaveClass('transition-[translate]', 'starting:translate-y-2', 'group-data-closing:translate-y-2');
  });
});
