import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Dropdown } from './Dropdown';

const OPTIONS = [
  { value: 'camisetas', label: 'Camisetas', checked: false },
  { value: 'pantalones', label: 'Pantalones', checked: false },
];

describe('Dropdown', () => {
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

  it('presionar el botón le da el foco también en Safari, donde un clic no enfoca botones', () => {
    render(<Dropdown label="Categoría" legend="Categoría" type="checkbox" options={OPTIONS} onSelect={vi.fn()} />);
    const button = screen.getByRole('button', { name: /Categoría/ });
    fireEvent.mouseDown(button);
    expect(button).toHaveFocus();
  });
});
