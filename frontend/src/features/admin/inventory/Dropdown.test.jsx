import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectFadesOut, stubExitAnimation } from '@/test/exitAnimation';
import { Dropdown } from './Dropdown';

const OPTIONS = [
  { value: 'camisetas', label: 'Camisetas', checked: false },
  { value: 'pantalones', label: 'Pantalones', checked: false },
];

describe('Dropdown', () => {
  it('elegir una opción cierra la lista con un desvanecido', async () => {
    const exit = stubExitAnimation();
    render(<Dropdown label="Categoría" legend="Categoría" type="radio" options={OPTIONS} onSelect={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: /Categoría/ }));
    const list = screen.getByRole('group', { name: 'Categoría' });
    await userEvent.click(screen.getByText('Camisetas'));
    await expectFadesOut(list, exit);
  });

  it('un clic en el texto de la opción la elige y cierra la lista', async () => {
    const onSelect = vi.fn();
    render(<Dropdown label="Categoría" legend="Categoría" type="radio" options={OPTIONS} onSelect={onSelect} />);
    await userEvent.click(screen.getByRole('button', { name: /Categoría/ }));
    await userEvent.click(screen.getByText('Camisetas'));
    expect(onSelect).toHaveBeenCalledWith('camisetas');
    expect(screen.queryByRole('group', { name: 'Categoría' })).toBeNull();
  });

  it('un clic fuera cierra la lista sin elegir', async () => {
    const onSelect = vi.fn();
    render(
      <>
        <Dropdown label="Categoría" legend="Categoría" type="radio" options={OPTIONS} onSelect={onSelect} />
        <p>fuera</p>
      </>,
    );
    await userEvent.click(screen.getByRole('button', { name: /Categoría/ }));
    await userEvent.click(screen.getByText('fuera'));
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.queryByRole('group', { name: 'Categoría' })).toBeNull();
  });

  it('Escape con el foco en la lista cierra solo la lista, no el diálogo que la contiene', async () => {
    const onDialogKey = vi.fn();
    document.addEventListener('keydown', onDialogKey);
    render(<Dropdown label="Categoría" legend="Categoría" type="radio" options={OPTIONS} onSelect={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: /Categoría/ }));
    screen.getByRole('group', { name: 'Categoría' }).focus();
    await userEvent.keyboard('{Escape}');
    document.removeEventListener('keydown', onDialogKey);
    expect(screen.queryByRole('group', { name: 'Categoría' })).toBeNull();
    expect(onDialogKey).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /Categoría/ })).toHaveFocus();
  });

  it('al presionar el botón el foco queda en él y no lo decide el navegador (Safari no enfoca botones)', () => {
    render(<Dropdown label="Categoría" legend="Categoría" type="checkbox" options={OPTIONS} onSelect={vi.fn()} />);
    const button = screen.getByRole('button', { name: /Categoría/ });
    expect(fireEvent.mouseDown(button)).toBe(false);
    expect(button).toHaveFocus();
  });

  it('Escape con la lista cerrada llega al diálogo que la contiene', async () => {
    const onDialogKey = vi.fn();
    document.addEventListener('keydown', onDialogKey);
    render(<Dropdown label="Categoría" legend="Categoría" type="radio" options={OPTIONS} onSelect={vi.fn()} />);
    screen.getByRole('button', { name: /Categoría/ }).focus();
    await userEvent.keyboard('{Escape}');
    document.removeEventListener('keydown', onDialogKey);
    expect(onDialogKey).toHaveBeenCalledTimes(1);
  });

  it('deshabilitado no abre la lista', async () => {
    render(<Dropdown label="Estado" legend="Estado" type="radio" options={OPTIONS} onSelect={vi.fn()} disabled />);
    const button = screen.getByRole('button', { name: 'Estado' });
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(screen.queryByRole('group', { name: 'Estado' })).toBeNull();
  });

  it('solo con `floating` la lista sale del contenedor con scroll; sin él cuelga del botón como siempre', async () => {
    const { rerender } = render(<Dropdown label="Estado" legend="Estado" type="radio" options={OPTIONS} onSelect={vi.fn()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Estado' }));
    expect(screen.getByRole('group', { name: 'Estado' })).toHaveClass('absolute', 'top-full', 'left-0');
    rerender(<Dropdown label="Estado" legend="Estado" type="radio" options={OPTIONS} onSelect={vi.fn()} floating />);
    expect(screen.getByRole('group', { name: 'Estado' })).toHaveClass('fixed', '[position-try-fallbacks:flip-block]');
    expect(screen.getByRole('group', { name: 'Estado' })).not.toHaveClass('absolute');
  });
});
